<?php
declare(strict_types=1);

final class AvatarController
{
    public function show(string $file): void
    {
        $file = basename($file);
        $path = __DIR__ . '/../../storage/uploads/avatars/' . $file;

        if ($file === '' || !is_file($path)) {
            Response::error('Avatar tidak ditemukan.', 404);
        }

        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($path) ?: 'application/octet-stream';

        header('Content-Type: ' . $mime);
        header('Content-Length: ' . (string) filesize($path));
        header('Cache-Control: public, max-age=86400');

        readfile($path);
        exit;
    }
}