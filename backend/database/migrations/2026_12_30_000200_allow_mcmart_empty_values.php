<?php

use App\Support\Import\McMartSchema;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Columns that hold empty values in the live MC Mart data but were required here (for example orders
 * without a customer record). They become optional; type, collation and default stay.
 */
return new class extends Migration
{
    public function up(): void
    {
        $mariadb = str_contains(strtolower((string) DB::selectOne('select version() as v')->v), 'mariadb');
        foreach (McMartSchema::data()['relax'] as $table => $names) {
            foreach (Schema::getColumns($table) as $c) {
                if (! in_array($c['name'], $names, true) || $c['nullable'] || ! empty($c['generation'])) {
                    continue;
                }
                $sql = "ALTER TABLE `$table` MODIFY `{$c['name']}` {$c['type']}";
                if (! empty($c['collation']) && ! str_contains($c['type'], 'json')) {
                    $sql .= " COLLATE {$c['collation']}";
                }
                $sql .= ' NULL';
                $default = $c['default'];
                if ($default !== null && strtoupper((string) $default) !== 'NULL') {
                    // MariaDB reports the default as SQL text, MySQL as the bare value
                    $asIs = $mariadb || preg_match('/^(CURRENT_TIMESTAMP(\(\d\))?|b\'[01]+\')$/i', $default) || is_numeric($default);
                    $sql .= ' DEFAULT '.($asIs ? $default : DB::getPdo()->quote($default));
                }
                DB::statement($sql);
            }
        }
    }

    public function down(): void {}
};
