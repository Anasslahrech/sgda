<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
   public function up(): void
{
    Schema::table('sgda_notifications', function (Blueprint $table) {
        $table->unsignedBigInteger('user_id')->nullable()->after('id');
        $table->string('title')->nullable()->after('user_id');
        $table->text('message')->nullable()->after('title');
        $table->string('icon')->nullable()->after('message');
        $table->string('color')->nullable()->after('icon');
        $table->string('link')->nullable()->after('color');
        $table->boolean('read')->default(false)->after('link');

        // Supprimer les colonnes native Laravel inutiles
        $table->dropColumn(['notifiable_type', 'notifiable_id', 'type']);
    });
}

public function down(): void
{
    Schema::table('sgda_notifications', function (Blueprint $table) {
        $table->dropColumn(['user_id', 'title', 'message', 'icon', 'color', 'link', 'read']);
        $table->string('type')->after('id');
        $table->string('notifiable_type')->after('type');
        $table->unsignedBigInteger('notifiable_id')->after('notifiable_type');
    });
}
};
