<?php
use App\Models\AlerteConfig;
use App\Models\User;

$configs = AlerteConfig::all();
foreach ($configs as $c) {
    echo $c->type . ' | email_actif=' . ($c->email_actif ? 'OUI' : 'NON') . ' | roles=' . json_encode($c->roles_destinataires) . PHP_EOL;
}

echo PHP_EOL;

$users = User::where('is_active', true)->get();
foreach ($users as $u) {
    echo $u->name . ' | email=' . ($u->email ?? 'NULL') . PHP_EOL;
}