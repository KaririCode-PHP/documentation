<?php

declare(strict_types=1);

require __DIR__ . '/vendor/autoload.php';

use KaririCode\Idempotency\Core\Idempotency;
use KaririCode\Idempotency\Core\Store\InMemoryStore;
use KaririCode\Idempotency\Enum\Outcome;
use KaririCode\Idempotency\ValueObject\IdempotencyKey;

$idempotency = new Idempotency(new InMemoryStore());
$stock = 1;

$reserve = static function (string $key, int $quantity) use ($idempotency, &$stock): string {
    if ($quantity < 1) {
        return 'invalid quantity';
    }

    $claim = $idempotency->begin(
        new IdempotencyKey($key),
        hash('sha256', 'ITEM-01:' . $quantity),
        scope: 'demo-shop',
    );

    if ($claim->outcome !== Outcome::Acquired) {
        return match ($claim->outcome) {
            Outcome::Replayed => 'replayed ' . $claim->payload,
            Outcome::Mismatched => 'same key, different request',
            Outcome::Outstanding => 'request still running',
        };
    }

    $result = 'out of stock';
    if ($stock >= $quantity) {
        $stock -= $quantity;
        $result = 'reservation R-1';
    }

    if (!$idempotency->complete($claim, $result)) {
        throw new RuntimeException('The claim expired before completion.');
    }

    return $result;
};

echo $reserve('reservation-demo-01', 1), PHP_EOL;
echo $reserve('reservation-demo-01', 1), PHP_EOL;
echo $reserve('reservation-demo-01', 2), PHP_EOL;
echo $reserve('reservation-demo-02', 1), PHP_EOL;
echo 'stock: ', $stock, PHP_EOL;
