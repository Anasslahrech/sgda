<?php

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:8081',
        'http://localhost:19000',
        'http://localhost:19006',
        'http://10.0.2.2:8081',
    ],

    'allowed_origins_patterns' => [
        '#https://.*\.ngrok-free\.dev#',
        '#https://.*\.ngrok-free\.app#',
    ],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => true,
];