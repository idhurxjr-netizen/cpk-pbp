<?php
declare(strict_types=1);

final class Router
{
    private array $routes = [];

    public function get(string $path, callable $handler): void
    {
        $this->add('GET', $path, $handler);
    }

    public function post(string $path, callable $handler): void
    {
        $this->add('POST', $path, $handler);
    }

    public function put(string $path, callable $handler): void
    {
        $this->add('PUT', $path, $handler);
    }

    public function delete(string $path, callable $handler): void
    {
        $this->add('DELETE', $path, $handler);
    }

    private function add(string $method, string $path, callable $handler): void
    {
        $path = $this->normalize($path);
        $segments = $path === '/' ? [] : explode('/', trim($path, '/'));
        $patternSegments = [];
        $paramNames = [];

        foreach ($segments as $segment) {
            if (preg_match('/^\{([A-Za-z_][A-Za-z0-9_]*)\}$/', $segment, $matches)) {
                $paramNames[] = $matches[1];
                $patternSegments[] = '([^/]+)';
            } else {
                $patternSegments[] = preg_quote($segment, '#');
            }
        }

        $pattern = '#^/' . implode('/', $patternSegments) . '$#';

        $this->routes[$method][] = [
            'pattern' => $pattern,
            'params' => $paramNames,
            'handler' => $handler,
        ];
    }

    public function dispatch(string $method, string $path): void
    {
        $path = $this->normalize($path);

        foreach ($this->routes[$method] ?? [] as $route) {
            if (!preg_match($route['pattern'], $path, $matches)) {
                continue;
            }

            array_shift($matches);
            $params = [];

            foreach ($route['params'] as $index => $name) {
                $params[$name] = urldecode($matches[$index] ?? '');
            }

            ($route['handler'])(...array_values($params));
            return;
        }

        Response::error('Endpoint tidak ditemukan.', 404);
    }

    private function normalize(string $path): string
    {
        $path = '/' . trim($path, '/');
        return $path === '/' ? '/' : $path;
    }
}