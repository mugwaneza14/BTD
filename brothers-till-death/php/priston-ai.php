<?php
/* ============================================================
   PRISTON AI - BACKEND PROXY
   ------------------------------------------------------------
   Iyi file yakira ubutumwa buva kuri js/priston-ai.js (fetch),
   ikabwohereza kuri Anthropic API ikoresheje API key yashyizwe
   muri priston-config.php (ntigaragara ku muntu ureba code ya
   frontend / browser), hanyuma ikagarura igisubizo.

   Ntugomba guhindura iyi file — hindura gusa priston-config.php
   ============================================================ */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

require_once __DIR__ . '/priston-config.php';

if (!defined('PRISTON_API_KEY') || PRISTON_API_KEY === 'PUT_YOUR_KEY_HERE' || trim(PRISTON_API_KEY) === '') {
    http_response_code(500);
    echo json_encode([
        'error' => 'no_api_key',
        'message' => "Priston AI ntiragira API key. Fungura php/priston-config.php, ushyireho Anthropic API key yawe kuri PRISTON_API_KEY."
    ]);
    exit;
}

$raw = file_get_contents('php://input');
$body = json_decode($raw, true);

if (!$body || !isset($body['messages']) || !is_array($body['messages'])) {
    http_response_code(400);
    echo json_encode(['error' => 'invalid_request', 'message' => 'Nta butumwa (messages) bwoherejwe.']);
    exit;
}

// Basic guard: limit conversation history sent per request (last 20 turns)
$messages = array_slice($body['messages'], -20);

// Basic guard: limit message text length to avoid abuse
foreach ($messages as &$m) {
    if (isset($m['content']) && is_string($m['content']) && strlen($m['content']) > 6000) {
        $m['content'] = substr($m['content'], 0, 6000);
    }
}
unset($m);

$payload = [
    'model'      => PRISTON_MODEL,
    'max_tokens' => PRISTON_MAX_TOKENS,
    'system'     => PRISTON_SYSTEM_PROMPT,
    'messages'   => $messages,
];

$ch = curl_init('https://api.anthropic.com/v1/messages');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST           => true,
    CURLOPT_POSTFIELDS     => json_encode($payload),
    CURLOPT_HTTPHEADER     => [
        'Content-Type: application/json',
        'x-api-key: ' . PRISTON_API_KEY,
        'anthropic-version: 2023-06-01',
    ],
    CURLOPT_TIMEOUT => 60,
]);

$response  = curl_exec($ch);
$curlError = curl_error($ch);
$httpCode  = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($curlError) {
    http_response_code(502);
    echo json_encode(['error' => 'connection_failed', 'message' => 'Ntibyashobotse guhuza na Anthropic API: ' . $curlError]);
    exit;
}

if ($httpCode !== 200) {
    http_response_code($httpCode);
    echo $response;
    exit;
}

$data = json_decode($response, true);
$text = '';
if (isset($data['content']) && is_array($data['content'])) {
    foreach ($data['content'] as $block) {
        if (isset($block['type']) && $block['type'] === 'text') {
            $text .= $block['text'];
        }
    }
}

echo json_encode(['reply' => $text]);




