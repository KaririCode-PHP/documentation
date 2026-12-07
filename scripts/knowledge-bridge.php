<?php

declare(strict_types=1);

// Deliberately bypass the generic CLI and its executable project configuration.
// Only code from the separately pinned DevKit checkout is autoloaded.
try {
    [$script, $toolchain, $operation, $root] = array_slice($argv, 0, 4);
    $src = realpath($toolchain . '/src');
    if (false === $src) {
        throw new RuntimeException('Missing trusted DevKit source.');
    }
    spl_autoload_register(static function (string $class) use ($src): void {
        $prefix = 'KaririCode\\Devkit\\';
        if (!str_starts_with($class, $prefix)) {
            return;
        }
        $relative = substr($class, strlen($prefix));
        if (1 !== preg_match('/^[a-zA-Z_][a-zA-Z0-9_]*(?:\\\\[a-zA-Z_][a-zA-Z0-9_]*)*$/D', $relative)) {
            throw new RuntimeException('Invalid class identity.');
        }
        $path = realpath($src . '/' . str_replace('\\', '/', $relative) . '.php');
        if (false !== $path && str_starts_with($path, $src . DIRECTORY_SEPARATOR)) {
            require $path;
        }
    });
    $read = static function (string $path): string {
        $bytes = file_get_contents($path);
        if (false === $bytes) {
            throw new RuntimeException('Cannot read artifact: ' . $path);
        }
        return $bytes;
    };
    $report = match ($operation) {
        'export' => new \KaririCode\Devkit\Core\DocumentationKnowledgeExport()->build($root, true, $argv[4] === '-' ? null : $argv[4]),
        'inspect' => new \KaririCode\Devkit\Core\DocumentationKnowledgeIntegrity()->inspect($read($argv[4])),
        'provenance' => new \KaririCode\Devkit\Core\DocumentationProvenance()->verify($root),
        'hydrate' => new \KaririCode\Devkit\Core\DocumentationPortalContent()->build($root, $read($argv[4]), $argv[5] === 'release'),
        'federate' => new \KaririCode\Devkit\Core\DocumentationKnowledgeFederation()->build(array_map($read, array_slice($argv, 5)), $argv[4] === 'release'),
        default => throw new RuntimeException('Unsupported knowledge operation.'),
    };
    echo json_encode($report, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR), PHP_EOL;
    exit(($report['passed'] ?? ([] === ($report['issues'] ?? []))) ? 0 : 1);
} catch (Throwable $error) {
    fwrite(STDERR, $error->getMessage() . PHP_EOL);
    exit(1);
}
