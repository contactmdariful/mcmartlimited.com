<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Copy and compare against one frozen view of Supabase, so a difference means the copy is wrong and
 * not that the live site wrote something in between.
 */
class CopyAndVerify extends Command
{
    protected $signature = 'zabely:copy-and-verify {--site-url= : New site origin} {--order-number-gap=0}';

    protected $description = 'Import from one Supabase snapshot and verify every value against that same snapshot';

    public function handle(): int
    {
        $source = DB::connection('supabase');
        $source->beginTransaction();
        try {
            $source->statement('set transaction isolation level repeatable read, read only');
            $options = ['--site-url' => $this->option('site-url')];
            $code = $this->call('zabely:import-supabase', $options + ['--force' => true, '--order-number-gap' => $this->option('order-number-gap')]);

            if ($code === self::SUCCESS) {
                $code = $this->call('zabely:verify-import', $options);
            }
            // After the comparison: it changes settings on purpose.
            return $code === self::SUCCESS ? $this->call('mcmart:finalize', array_filter($options)) : $code;
        } finally {
            $source->rollBack(); // nothing was written: the transaction is read only
        }
    }
}
