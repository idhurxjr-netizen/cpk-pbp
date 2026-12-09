<?php
declare(strict_types=1);

final class Conversation
{
    public function __construct(private PDO $pdo)
    {
    }

    public function findOrCreate(string $me, string $other): array
    {
        [$userA, $userB] = strcmp($me, $other) < 0
            ? [$me, $other]
            : [$other, $me];

        $stmt = $this->pdo->prepare(
            'SELECT id, user_a_id, user_b_id, created_at
             FROM conversations
             WHERE user_a_id = :user_a AND user_b_id = :user_b
             LIMIT 1'
        );
        $stmt->execute(['user_a' => $userA, 'user_b' => $userB]);
        $conversation = $stmt->fetch();

        if ($conversation) {
            return $conversation;
        }

        $id = Ulid::generate();

        try {
            $stmt = $this->pdo->prepare(
                'INSERT INTO conversations (id, user_a_id, user_b_id)
                 VALUES (:id, :user_a, :user_b)'
            );
            $stmt->execute([
                'id' => $id,
                'user_a' => $userA,
                'user_b' => $userB,
            ]);
        } catch (PDOException $e) {
            if ($e->getCode() !== '23000') {
                throw $e;
            }
        }

        $stmt = $this->pdo->prepare(
            'SELECT id, user_a_id, user_b_id, created_at
             FROM conversations
             WHERE user_a_id = :user_a AND user_b_id = :user_b
             LIMIT 1'
        );
        $stmt->execute(['user_a' => $userA, 'user_b' => $userB]);

        return $stmt->fetch() ?: [];
    }

    public function findForUser(string $id, string $me): ?array
    {
        $stmt = $this->pdo->prepare(
            'SELECT id, user_a_id, user_b_id, created_at
             FROM conversations
             WHERE id = :id
               AND (user_a_id = :me_a OR user_b_id = :me_b)
             LIMIT 1'
        );

        $stmt->execute([
            'id' => $id,
            'me_a' => $me,
            'me_b' => $me,
        ]);

        $conversation = $stmt->fetch();

        return $conversation ?: null;
    }

    public function allForUser(string $me): array
    {
        $sql = 'SELECT c.id, c.user_a_id, c.user_b_id, c.created_at,
                       u.id AS other_id, u.name AS other_name,
                       u.avatar_path AS other_avatar
                FROM conversations c
                INNER JOIN users u
                  ON u.id = IF(c.user_a_id = :me_a, c.user_b_id, c.user_a_id)
                WHERE c.user_a_id = :me_b OR c.user_b_id = :me_c
                ORDER BY c.created_at DESC';

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute([
            'me_a' => $me,
            'me_b' => $me,
            'me_c' => $me,
        ]);

        return $stmt->fetchAll();
    }
}