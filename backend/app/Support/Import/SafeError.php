<?php

namespace App\Support\Import;

use Illuminate\Database\QueryException;
use Throwable;

/** An error without row values: import logs may be public. */
final class SafeError
{
    public static function describe(Throwable $e): string
    {
        $message = $e instanceof QueryException ? ($e->getPrevious()?->getMessage() ?? '') : $e->getMessage();
        $message = preg_replace(["/'[^']*'/", '/"[^"]*"/', '/DETAIL:.*/s', '/\d{6,}/'], ["'?'", '"?"', '', '#'], $message);
        if (preg_match("/column '?\??'? at row|cannot be null|doesn't have a default|Unknown column/i", (string) $message)
            && $e instanceof QueryException && preg_match("/(?:Column|Field|column) '([a-z_]+)'/", $e->getPrevious()?->getMessage() ?? '', $m)) {
            $message .= " [column {$m[1]}]";
        }

        return class_basename($e).': '.mb_substr((string) $message, 0, 300);
    }
}
