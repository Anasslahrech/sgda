<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class CorsMiddleware
{
    private function isAllowed(?string $origin): bool
    {
        if (!$origin) return false;

        $allowed = [
            'http://localhost:5173',
            'http://127.0.0.1:5173',
            'http://localhost:8081',
            'http://localhost:19000',
            'http://localhost:19006',
            'http://10.0.2.2:8081',
        ];

        if (in_array($origin, $allowed)) return true;

        if (preg_match('#https://.*\.ngrok-free\.(dev|app)#', $origin)) return true;

        return false;
    }

    public function handle(Request $request, Closure $next)
    {
        $origin = $request->headers->get('Origin');
        $allowed = $this->isAllowed($origin);

        $headers = [
            'Access-Control-Allow-Methods'     => 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
            'Access-Control-Allow-Headers'     => 'Content-Type, Authorization, Accept, X-Requested-With, ngrok-skip-browser-warning',
            'Access-Control-Allow-Credentials' => 'true',
            'Access-Control-Max-Age'           => '86400',
        ];

        if ($allowed) {
            $headers['Access-Control-Allow-Origin'] = $origin;
        }

        // Répondre immédiatement au preflight OPTIONS
        if ($request->getMethod() === 'OPTIONS') {
            return response()->json([], 200, $headers);
        }

        $response = $next($request);

        foreach ($headers as $key => $value) {
            $response->headers->set($key, $value);
        }

        return $response;
    }
}