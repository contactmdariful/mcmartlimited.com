<?php

namespace App\Console\Commands;

use App\Support\Import\McMartSchema;
use App\Support\Import\RowComparator;
use App\Support\Import\SupabaseImportPlan;
use App\Support\Import\ValueConverter;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Proves the copy is complete and exact:
 *  1. same row count in every table,
 *  2. money/stock totals,
 *  3. (deep, default) every row by primary key and every column value, Supabase vs MySQL.
 * Prints only table/column names and row ids (never personal data). Exits non-zero on any difference.
 */
class VerifyImport extends Command
{
    protected $signature = 'zabely:verify-import
        {--site-url= : Same value given to zabely:import-supabase}
        {--supabase-url= : Supabase project URL (default SUPABASE_URL)}
        {--no-deep : Only counts and totals}';

    protected $description = 'Compare Supabase and MySQL: counts, totals and every value of every row';

    private int $problems = 0;

    public function handle(): int
    {
        $source = DB::connection('supabase');
        $target = DB::connection();

        $this->info('0) Every MC Mart table and column has a home');
        $plan = array_flip(SupabaseImportPlan::tables());
        foreach ($source->select("select table_name, column_name from information_schema.columns c where table_schema = 'public' and exists (select 1 from pg_tables p where p.schemaname = 'public' and p.tablename = c.table_name)") as $c) {
            if ($c->table_name === 'landing_settings') {
                continue; // converted into the new landing pages, not copied row for row
            }
            if (! isset($plan[$c->table_name]) || ! Schema::hasColumn($c->table_name, $c->column_name)) {
                $this->report(false, "  {$c->table_name}.{$c->column_name} is not copied");
            }
        }

        $this->info('1) Row counts');
        $this->line(sprintf('  %-28s %10s %10s', 'table', 'supabase', 'mysql'));
        $pairs = [['users', 'auth.users where deleted_at is null', 'users']];
        foreach (SupabaseImportPlan::tables() as $t) {
            if ($this->sourceColumns($source, $t)) {
                $pairs[] = [$t, "public.\"$t\"", $t];
            }
        }
        foreach ($pairs as [$label, $from, $to]) {
            $a = (int) $source->selectOne("select count(*) as c from $from")->c;
            $b = (int) $target->table($to)->count();
            $this->report($a === $b, sprintf('  %-28s %10d %10d', $label, $a, $b));
        }

        $this->info('2) Totals');
        foreach (SupabaseImportPlan::checksums() as $table => $columns) {
            foreach ($columns as $col) {
                if (! in_array($col, $this->sourceColumns($source, $table), true)) {
                    continue;
                }
                $a = (string) ($source->selectOne("select coalesce(sum(\"$col\"), 0)::numeric(20,2) as s from public.\"$table\"")->s ?? '0');
                $b = (string) ($target->selectOne("select cast(coalesce(sum(`$col`), 0) as decimal(20,2)) as s from `$table`")->s ?? '0');
                $this->report(bccomp($a, $b, 2) === 0, sprintf('  sum(%s.%s)', $table, $col));
            }
        }

        if (! $this->option('no-deep')) {
            $this->info('3) Every row and every value');
            $converter = new ValueConverter(
                (string) ($this->option('supabase-url') ?: env('SUPABASE_URL', '')),
                $this->option('site-url') ?: null,
            );
            $cmp = new RowComparator;
            $this->deepUsers($source, $target, $converter, $cmp);
            foreach (SupabaseImportPlan::tables() as $table) {
                $this->deepTable($table, $source, $target, $converter, $cmp);
            }
        }

        if ($this->problems) {
            $this->error("{$this->problems} difference(s) found — do not switch over.");

            return self::FAILURE;
        }
        $this->info('Everything matches: counts, totals, and every value of every row.');

        return self::SUCCESS;
    }

    /** @return list<string> empty when MC Mart has no such table */
    private function sourceColumns($source, string $table): array
    {
        return array_column($source->select("select column_name from information_schema.columns where table_schema = 'public' and table_name = ?", [$table]), 'column_name');
    }

    private function report(bool $ok, string $line): void
    {
        $this->problems += $ok ? 0 : 1;
        $this->line($line.' '.($ok ? 'OK' : 'MISMATCH'));
    }

    /** @return array<string,string> writable column => MySQL type */
    private function columns(string $table): array
    {
        $cols = [];
        foreach (Schema::getColumns($table) as $c) {
            if (empty($c['generation'])) {
                $cols[$c['name']] = \App\Support\Rest\JsonColumns::type($table, $c['name'], $c['type_name']);
            }
        }

        return $cols;
    }

    /** @return list<string> */
    private function primaryKey(string $table): array
    {
        foreach (Schema::getIndexes($table) as $i) {
            if ($i['primary']) {
                return $i['columns'];
            }
        }

        return ['id'];
    }

    private function deepTable(string $table, $source, $target, ValueConverter $converter, RowComparator $cmp): void
    {
        // Columns added after the move (never in Supabase) are not compared.
        $cols = array_diff_key($this->columns($table), array_flip(\App\Support\Import\SupabaseImportPlan::localOnlyColumns()[$table] ?? []));
        $pk = $this->primaryKey($table);
        $key = fn ($row) => implode('|', array_map(fn ($k) => (string) $row->{$k}, $pk));

        $sourceCols = $this->sourceColumns($source, $table);
        if (! $sourceCols) {
            return;
        }
        $expressions = [];
        foreach (array_keys($cols) as $c) {
            if (($e = McMartSchema::expression($table, $c, $sourceCols)) !== null) {
                $expressions[$c] = "$e as \"$c\"";
            }
        }
        $cols = array_intersect_key($cols, $expressions);
        $pk = array_values(array_intersect($pk, array_keys($cols))) ?: [array_key_first($cols)];
        $src = [];
        $select = implode(', ', $expressions);
        foreach ($source->select("select $select from public.\"$table\"") as $row) {
            $src[$key($row)] = $row;
        }
        $dst = [];
        foreach ($target->table($table)->select(array_keys($cols))->get() as $row) {
            $dst[$key($row)] = $row;
        }

        $missing = array_diff_key($src, $dst);
        $extra = array_diff_key($dst, $src);
        $badCols = [];
        $example = [];
        foreach (array_intersect_key($src, $dst) as $id => $s) {
            $d = $dst[$id];
            foreach ($cols as $col => $type) {
                if (! $cmp->same($converter->convert($s->{$col}, $type), $d->{$col}, $type)) {
                    $badCols[$col] = ($badCols[$col] ?? 0) + 1;
                    $example[$col] ??= $id;
                }
            }
        }

        $ok = ! $missing && ! $extra && ! $badCols;
        $detail = sprintf('  %-28s %5d rows × %2d columns', $table, count($src), count($cols));
        if ($missing) {
            $detail .= ' | missing in MySQL: '.count($missing).'';
        }
        if ($extra) {
            $detail .= ' | extra in MySQL: '.count($extra);
        }
        foreach ($badCols as $col => $n) {
            $detail .= " | $col differs in $n row(s)";
        }
        $this->report($ok, $detail);
    }

    private function deepUsers($source, $target, ValueConverter $converter, RowComparator $cmp): void
    {
        $src = [];
        foreach ($source->select("select id, email, phone, encrypted_password, created_at from auth.users where deleted_at is null") as $u) {
            $src[$u->id] = $u;
        }
        $dst = $target->table('users')->get(['id', 'email', 'phone', 'password', 'created_at'])->keyBy('id');
        $bad = 0;
        $missing = 0;
        foreach ($src as $id => $u) {
            $d = $dst[$id] ?? null;
            if (! $d) {
                $missing++;

                continue;
            }
            $same = ($u->email ?: null) === $d->email
                && ($u->phone ?: null) === $d->phone
                && ($u->encrypted_password ?: null) === $d->password
                && $cmp->same($converter->convert($u->created_at, 'datetime'), $d->created_at, 'datetime');
            $bad += $same ? 0 : 1;
        }
        $extra = count($dst) - (count($src) - $missing);
        $this->report(! $bad && ! $missing && ! $extra,
            sprintf('  %-28s %5d rows (email, phone, password hash, created) | missing %d | different %d | extra %d',
                'users', count($src), $missing, $bad, $extra));
    }
}
