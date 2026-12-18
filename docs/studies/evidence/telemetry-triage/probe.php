<?php

declare(strict_types=1);

function verify(bool $condition, string $message): void
{
    if (!$condition) {
        throw new RuntimeException($message);
    }
}

function invoke(string $cli, array $args): array
{
    $process = proc_open(
        [PHP_BINARY, $cli, ...$args],
        [0 => ['file', '/dev/null', 'r'], 1 => ['pipe', 'w'], 2 => ['pipe', 'w']],
        $pipes,
        sys_get_temp_dir(),
        ['APP_ENV' => 'local'] + getenv(),
    );
    verify(is_resource($process), 'Could not start Telemetry CLI.');
    $stdout = stream_get_contents($pipes[1]);
    $stderr = stream_get_contents($pipes[2]);
    fclose($pipes[1]);
    fclose($pipes[2]);
    verify(proc_close($process) === 0 && $stderr === '', "CLI failure: $stdout $stderr");

    return json_decode($stdout, true, flags: JSON_THROW_ON_ERROR);
}

function state(string $path): array
{
    $db = new PDO('sqlite:' . $path);
    $db->exec('PRAGMA query_only = ON');
    $db->beginTransaction();
    $snapshots = $db->query('SELECT sequence, temperature, hot FROM checkpoints ORDER BY device')->fetchAll(PDO::FETCH_NUM);
    $alerts = $db->query('SELECT sequence FROM alerts ORDER BY sequence')->fetchAll(PDO::FETCH_COLUMN);
    $db->commit();

    return [$snapshots, $alerts];
}

$root = realpath($argv[1] ?? '.');
$cli = $root . '/field-guide/telemetry-cli.php';
verify(is_file($cli), 'Pass the Examples checkout path.');
$fixture = json_decode(file_get_contents(__DIR__ . '/contract.json'), true, flags: JSON_THROW_ON_ERROR);
$dir = sys_get_temp_dir() . '/telemetry-gap-' . bin2hex(random_bytes(8));
verify(mkdir($dir, 0700), 'Cannot create disposable directory.');
$db = $dir . '/telemetry.sqlite';
try {
    verify(invoke($cli, ['init', $db]) === ['ok' => true], 'Init did not succeed.');
    foreach ($fixture['cases'] as $index => $case) {
        $input = ['sequence' => $case['sequence'], 'tenthsC' => $case['tenthsC']];
        $output = invoke($cli, ['run', 'RecordReading', json_encode($input, JSON_THROW_ON_ERROR), $db]);
        [$checkpoint, $alerts] = state($db);
        verify($output === ['ok' => true, 'status' => $case['status'], 'checkpoint' => $case['snapshot'][0]],
            'Unexpected decision at step ' . ($index + 1));
        verify($checkpoint === [$case['snapshot']] && $alerts === $case['alerts'], 'Unexpected durable effect at step ' . ($index + 1));
        echo json_encode(['step' => $index + 1, 'sent' => $input, 'reply' => $output,
            'durable_checkpoint' => $checkpoint[0], 'durable_alerts' => $alerts], JSON_THROW_ON_ERROR) . PHP_EOL;
    }
} finally {
    foreach (glob($dir . '/*') ?: [] as $file) {
        unlink($file);
    }
    rmdir($dir);
}
