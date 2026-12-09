<?php
declare(strict_types=1);

final class Contact
{
    public function __construct(private PDO $pdo)
    {
    }

    public function allForOwner(string $ownerId): array
    {
        $sql = "SELECT c.id, c.alias, c.created_at,
                       u.id AS user_id, u.name, u.phone, u.avatar_path
                FROM contacts c
                INNER JOIN users u ON u.id = c.contact_user_id
                WHERE c.owner_id = :owner_id
                ORDER BY (c.alias IS NULL OR c.alias = '') ASC,
                         c.alias ASC,
                         u.name ASC";

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute(['owner_id' => $ownerId]);

        return $stmt->fetchAll();
    }

    public function findForOwner(string $id, string $ownerId): ?array
    {
        $sql = "SELECT c.id, c.alias, c.created_at, c.contact_user_id,
                       u.name, u.phone, u.avatar_path
                FROM contacts c
                INNER JOIN users u ON u.id = c.contact_user_id
                WHERE c.id = :id AND c.owner_id = :owner_id
                LIMIT 1";

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'owner_id' => $ownerId,
        ]);

        $contact = $stmt->fetch();

        return $contact ?: null;
    }

    public function exists(string $ownerId, string $contactUserId): bool
    {
        $stmt = $this->pdo->prepare(
            'SELECT 1 FROM contacts
             WHERE owner_id = :owner_id
               AND contact_user_id = :contact_user_id
             LIMIT 1'
        );

        $stmt->execute([
            'owner_id' => $ownerId,
            'contact_user_id' => $contactUserId,
        ]);

        return (bool) $stmt->fetchColumn();
    }

    public function create(
        string $id,
        string $ownerId,
        string $contactUserId,
        ?string $alias
    ): array {
        $stmt = $this->pdo->prepare(
            'INSERT INTO contacts (id, owner_id, contact_user_id, alias)
             VALUES (:id, :owner_id, :contact_user_id, :alias)'
        );

        $stmt->execute([
            'id' => $id,
            'owner_id' => $ownerId,
            'contact_user_id' => $contactUserId,
            'alias' => $alias,
        ]);

        return $this->findForOwner($id, $ownerId) ?? [];
    }

    public function updateAlias(string $id, string $ownerId, ?string $alias): array
    {
        $stmt = $this->pdo->prepare(
            'UPDATE contacts SET alias = :alias
             WHERE id = :id AND owner_id = :owner_id'
        );

        $stmt->execute([
            'alias' => $alias,
            'id' => $id,
            'owner_id' => $ownerId,
        ]);

        return $this->findForOwner($id, $ownerId) ?? [];
    }

    public function delete(string $id, string $ownerId): bool
    {
        $stmt = $this->pdo->prepare(
            'DELETE FROM contacts WHERE id = :id AND owner_id = :owner_id'
        );

        $stmt->execute([
            'id' => $id,
            'owner_id' => $ownerId,
        ]);

        return $stmt->rowCount() > 0;
    }
}