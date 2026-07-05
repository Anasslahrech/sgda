<?php
use App\Models\User;

User::where('email', 'admin@example.com')
    ->update(['email' => 'anas.lahrech13@gmail.com']);

echo "Email admin mis à jour." . PHP_EOL;