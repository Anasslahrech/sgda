<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
| Ce projet est une API pure. Il n'y a pas de routes web.
| La route "login" n'est PAS définie ici intentionnellement.
| L'erreur d'authentification est gérée dans bootstrap/app.php
| pour retourner un JSON 401 au lieu d'une redirection.
*/

Route::get('/', function () {
    return response()->json([
        'app'     => 'SGDA API',
        'version' => '1.0.0',
        'status'  => 'running',
        'docs'    => '/api/...',
    ]);
});