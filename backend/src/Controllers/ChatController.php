<?php
declare(strict_types=1);

final class ChatController
{
    public function __construct(private array $config)
    {
    }

    public function index(): void
    {
        $me = Auth::user($this->pdo(), $this->config);

        $conversations = (new Conversation($this->pdo()))->allForUser($me['id']);
        $latestMessages = (new Message($this->pdo()))->latestForConversations(
            array_column($conversations, 'id')
        );

        $latestByConversation = [];

        foreach ($latestMessages as $message) {
            $latestByConversation[$message['conversation_id']] = $message;
        }

        foreach ($conversations as &$conversation) {
            $conversation['last_message'] =
                $latestByConversation[$conversation['id']] ?? null;
        }
        unset($conversation);

        Response::json([
            'data' => [
                'conversations' => $conversations,
            ],
        ]);
    }

    public function start(): void
    {
        $me = Auth::user($this->pdo(), $this->config);
        $data = $this->jsonBody();

        $otherId = trim((string) ($data['user_id'] ?? ''));

        if ($otherId === '' || $otherId === $me['id']) {
            Response::error('Pilih pengguna lain.', 422, [
                'user_id' => 'Pengguna tidak valid.',
            ]);
        }

        $other = (new User($this->pdo()))->findById($otherId);

        if ($other === null) {
            Response::error('Pengguna tidak ditemukan.', 404);
        }

        $conversation = (new Conversation($this->pdo()))->findOrCreate(
            $me['id'],
            $otherId
        );

        if ($conversation === []) {
            Response::error('Gagal membuat percakapan.', 500);
        }

        Response::json([
            'data' => [
                'conversation' => $conversation,
                'other' => $other,
            ],
        ]);
    }

    public function messages(string $id): void
    {
        $me = Auth::user($this->pdo(), $this->config);
        $conversation = (new Conversation($this->pdo()))->findForUser($id, $me['id']);

        if ($conversation === null) {
            Response::error('Percakapan tidak ditemukan.', 404);
        }

        $messages = new Message($this->pdo());
        $messages->markRead($id, $me['id']);

        Response::json([
            'data' => [
                'conversation' => $conversation,
                'messages' => $messages->listForConversation($id),
            ],
        ]);
    }

    public function send(string $id): void
    {
        $me = Auth::user($this->pdo(), $this->config);
        $conversation = (new Conversation($this->pdo()))->findForUser($id, $me['id']);

        if ($conversation === null) {
            Response::error('Percakapan tidak ditemukan.', 404);
        }

        $data = $this->jsonBody();
        $body = trim((string) ($data['body'] ?? ''));

        if ($body === '' || mb_strlen($body) > 2000) {
            Response::error('Pesan harus 1-2000 karakter.', 422, [
                'body' => 'Pesan tidak valid.',
            ]);
        }

        $message = (new Message($this->pdo()))->create(
            Ulid::generate(),
            $id,
            $me['id'],
            $body
        );

        Response::json([
            'data' => [
                'message' => $message,
            ],
        ], 201);
    }

    private function jsonBody(): array
    {
        $raw = file_get_contents('php://input');
        $data = json_decode($raw !== false ? $raw : '', true);

        if (!is_array($data)) {
            Response::error('Body harus berupa JSON yang valid.', 400);
        }

        return $data;
    }

    private function pdo(): PDO
    {
        return DB::connect($this->config['db']);
    }
}   