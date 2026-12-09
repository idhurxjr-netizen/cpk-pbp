<?php
declare(strict_types=1);

final class ContactController
{
    public function __construct(private array $config)
    {
    }

    public function index(): void
    {
        $user = Auth::user($this->pdo(), $this->config);
        $contacts = (new Contact($this->pdo()))->allForOwner($user['id']);

        Response::json([
            'data' => [
                'contacts' => $contacts,
            ],
        ]);
    }

    public function store(): void
    {
        $user = Auth::user($this->pdo(), $this->config);
        $data = $this->jsonBody();

        $phone = trim((string) ($data['phone'] ?? ''));
        $alias = trim((string) ($data['alias'] ?? ''));

        $errors = [];

        if (!preg_match('/^[0-9]{10,15}$/', $phone)) {
            $errors['phone'] = 'Nomor HP harus 10-15 digit angka.';
        }

        if (mb_strlen($alias) > 100) {
            $errors['alias'] = 'Alias maksimal 100 karakter.';
        }

        if ($errors !== []) {
            Response::error('Validasi gagal.', 422, $errors);
        }

        $users = new User($this->pdo());
        $target = $users->findByPhone($phone);

        if ($target === null) {
            Response::error('Nomor HP tidak terdaftar.', 404, [
                'phone' => 'Nomor HP tidak ditemukan.',
            ]);
        }

        if ($target['id'] === $user['id']) {
            Response::error('Tidak bisa menambahkan diri sendiri.', 422, [
                'phone' => 'Gunakan nomor pengguna lain.',
            ]);
        }

        $contacts = new Contact($this->pdo());

        if ($contacts->exists($user['id'], $target['id'])) {
            Response::error('Kontak sudah ada.', 409);
        }

        try {
            $contact = $contacts->create(
                Ulid::generate(),
                $user['id'],
                $target['id'],
                $alias !== '' ? $alias : null
            );
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                Response::error('Kontak sudah ada.', 409);
            }

            error_log($e->getMessage());
            Response::error('Gagal menambahkan kontak.', 500);
        }

        Response::json([
            'data' => [
                'contact' => $contact,
            ],
        ], 201);
    }

    public function update(string $id): void
    {
        $user = Auth::user($this->pdo(), $this->config);
        $data = $this->jsonBody();

        $alias = trim((string) ($data['alias'] ?? ''));

        if (mb_strlen($alias) > 100) {
            Response::error('Validasi gagal.', 422, [
                'alias' => 'Alias maksimal 100 karakter.',
            ]);
        }

        $contacts = new Contact($this->pdo());

        if ($contacts->findForOwner($id, $user['id']) === null) {
            Response::error('Kontak tidak ditemukan.', 404);
        }

        $contact = $contacts->updateAlias(
            $id,
            $user['id'],
            $alias !== '' ? $alias : null
        );

        Response::json([
            'data' => [
                'contact' => $contact,
            ],
        ]);
    }

    public function destroy(string $id): void
    {
        $user = Auth::user($this->pdo(), $this->config);
        $deleted = (new Contact($this->pdo()))->delete($id, $user['id']);

        if (!$deleted) {
            Response::error('Kontak tidak ditemukan.', 404);
        }

        Response::noContent();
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