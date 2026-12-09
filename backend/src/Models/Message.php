<?php
declare(strict_types=1);

final class Message
{
    public function __construct(private PDO $pdo)
    {
    }

    public function listForConversation(string $conversationId): array
    {
        $sql = 'SELECT m.id, m.body, m.message_type, m.image_path,
                       m.created_at, m.sender_id,
                       u.name AS sender_name, u.avatar_path AS sender_avatar
                FROM messages m
                INNER JOIN users u ON u.id = m.sender_id
                WHERE m.conversation_id = :conversation_id
                ORDER BY m.created_at ASC, m.id ASC
                LIMIT 100';

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute(['conversation_id' => $conversationId]);

        return $stmt->fetchAll();
    }

    public function create(
        string $id,
        string $conversationId,
        string $senderId,
        string $body
    ): array {
        $stmt = $this->pdo->prepare(
            "INSERT INTO messages (id, conversation_id, sender_id, message_type, body)
             VALUES (:id, :conversation_id, :sender_id, 'text', :body)"
        );

        $stmt->execute([
            'id' => $id,
            'conversation_id' => $conversationId,
            'sender_id' => $senderId,
            'body' => $body,
        ]);

        return $this->findById($id) ?? [];
    }

    public function findById(string $id): ?array
    {
        $sql = 'SELECT m.id, m.body, m.message_type, m.image_path,
                       m.created_at, m.sender_id,
                       u.name AS sender_name, u.avatar_path AS sender_avatar
                FROM messages m
                INNER JOIN users u ON u.id = m.sender_id
                WHERE m.id = :id
                LIMIT 1';

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute(['id' => $id]);

        $message = $stmt->fetch();

        return $message ?: null;
    }

    public function latestForConversations(array $conversationIds): array
    {
        if ($conversationIds === []) {
            return [];
        }

        $placeholders = implode(',', array_fill(0, count($conversationIds), '?'));

        $sql = "SELECT m.conversation_id, m.body, m.created_at, m.sender_id
                FROM messages m
                INNER JOIN (
                    SELECT conversation_id, MAX(id) AS max_id
                    FROM messages
                    WHERE conversation_id IN ($placeholders)
                    GROUP BY conversation_id
                ) latest ON latest.max_id = m.id";

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute(array_values($conversationIds));

        return $stmt->fetchAll();
    }

    public function markRead(string $conversationId, string $me): void
    {
        $stmt = $this->pdo->prepare(
            'UPDATE messages SET is_read = 1
             WHERE conversation_id = :conversation_id
               AND sender_id <> :me
               AND is_read = 0'
        );

        $stmt->execute([
            'conversation_id' => $conversationId,
            'me' => $me,
        ]);
    }
}