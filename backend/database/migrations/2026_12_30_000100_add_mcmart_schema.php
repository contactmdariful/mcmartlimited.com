<?php

use App\Support\Import\McMartSchema;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Tables and columns of the old MC Mart database that ChinaStoreBD does not have. Additive only. */
return new class extends Migration
{
    public function up(): void
    {
        foreach (McMartSchema::data()['add'] as $table => $columns) {
            Schema::table($table, function (Blueprint $t) use ($table, $columns) {
                foreach ($columns as [$name, $kind, $default]) {
                    if (! Schema::hasColumn($table, $name)) {
                        $this->column($t, $name, $kind, $default)->nullable();
                    }
                }
            });
        }

        foreach (McMartSchema::data()['new'] as $table => $spec) {
            if (Schema::hasTable($table)) {
                continue;
            }
            Schema::create($table, function (Blueprint $t) use ($spec) {
                foreach ($spec['columns'] as [$name, $kind, $default]) {
                    $column = $this->column($t, $name, $kind, $default);
                    $name === $spec['primary'] ? $column->primary() : $column->nullable();
                }
                foreach ($spec['unique'] as $i => $cols) {
                    $t->unique($cols, substr(implode('_', $cols), 0, 40)."_u$i");
                }
            });
        }
    }

    private function column(Blueprint $t, string $name, string $kind, mixed $default)
    {
        $column = match ($kind) {
            'uuid' => $t->char($name, 36),
            'string' => $t->string($name, 150),
            'text' => $t->mediumText($name),
            'decimal' => $t->decimal($name, 20, 6),
            'int' => $t->integer($name),
            'bigint' => $t->bigInteger($name),
            'bool' => $t->boolean($name),
            'json' => $t->json($name),
            'datetime' => $t->dateTime($name, 6),
            'date' => $t->date($name),
        };
        if ($default === 'now' && $kind === 'datetime') {
            $column->useCurrent();
        } elseif ($default !== null && ! in_array($kind, ['text', 'json', 'datetime'], true)) {
            $column->default($default);
        }

        return $column;
    }

    public function down(): void
    {
        foreach (McMartSchema::newTables() as $table) {
            Schema::dropIfExists($table);
        }
    }
};
