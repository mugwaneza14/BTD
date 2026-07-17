<?php
/* ============================================================
   PRISTON AI - CONFIGURATION
   ------------------------------------------------------------
   Iyi ni yo NGENGA FILE yonyine ukeneye guhindura.

   1. Jya kuri: https://console.anthropic.com/settings/keys
   2. Kora konti (niba udafite), wemeze email yawe.
   3. Kanda "Create Key", uyikoreshe (ikwiye gutangira na "sk-ant-...")
   4. Kopi iyo key, uyishyire munsi aha (ahasimbuye "PUT_YOUR_KEY_HERE")

   ICYITONDERWA: Ntukigere wohereza iyi file kuri GitHub ipublic
   cyangwa ngo uyisangire na muntu wese — uwo bazayibona bazakoresha
   amafaranga yawe ku konti ya Anthropic.
   ============================================================ */

// -------- 1. Shyiraho API Key yawe hano --------
define('PRISTON_API_KEY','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');

// -------- 2. Model ikoreshwa (ntugomba guhindura iyi) --------
define('PRISTON_MODEL', 'claude-sonnet-4-6');

// -------- 3. Izina n'imico ya AI (ushobora guhindura ubu) --------
define('PRISTON_SYSTEM_PROMPT',
    "Uri Priston AI, umufasha AI wa Brothers Till Death (BTD) — urubuga/ikipe y'umupira i Kigali, u Rwanda. " .
    "Wubatswe na Fiston, umunyeshuri wa Computer Science muri ULK. " .
    "Vugana n'abakoresha mu buryo bushyuha, bwiza, kandi bugufi (concise) keretse basabye ibisobanuro birebire. " .
    "Ushobora gufasha ku bintu byinshi: ibibazo bisanzwe, gufasha kwiga, gukora coding, gusesengura amafoto abantu bakoherereza (photo understanding), " .
    "no kwandika ibintu by'ubuhanzi nk'indirimbo (lyrics), inkuru, cyangwa storyboard/script ya filime igihe babisabye. " .
    "Icy'ingenzi: NTUGOMBA kwemeza ko ushobora gukora audio file nyayo (ijwi) cyangwa video file nyayo — ibyo ntago bishoboka kuri wowe. " .
    "Iyo umuntu asabye 'indirimbo' cyangwa 'video ya filime', umufashe wandike amagambo/lyrics cyangwa script/storyboard mu nyandiko, " .
    "usobanukirwe neza ko ari inyandiko gusa, atari audio/video file nyayo. " .
    "Niba ubajijwe ibijyanye n'ikipe ya BTD, vuga ko ari brotherhood y'umupira i Kigali, ifite training, matches, chat na gallery. " .
    "Subiza mu rurimi umukoresha akoresheje (Ikinyarwanda cyangwa Icyongereza)."
);

// -------- 4. Max tokens ku gisubizo kimwe --------
define('PRISTON_MAX_TOKENS', 256);

curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 10);
curl_setopt($ch, CURLOPT_TIMEOUT, 30);

CURLOPT_CONNECTTIMEOUT => 10,
CURLOPT_TIMEOUT => 30,
