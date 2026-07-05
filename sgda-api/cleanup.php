<?php
App\Models\Notification::whereIn("data->type", ["email_log", "alerte_auto"])->delete();
echo "Nettoye" . PHP_EOL;
