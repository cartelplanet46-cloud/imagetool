<?php
// Registration / enquiry form handler for image.cartelplanet.in
// Emails each lead to the team and keeps a CSV copy outside the public folder.
declare(strict_types=1);

const LEAD_TO   = 'contact@cartelplanet.in';          // where leads are emailed
const LEAD_FROM = 'noreply@image.cartelplanet.in';     // create this mailbox (or change to an existing one) in Hostinger
const MAX_PER_HOUR = 5;                                // per IP

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function out(int $code, array $body): void { http_response_code($code); echo json_encode($body); exit; }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(405, ['ok' => false, 'error' => 'Method not allowed']);
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && !preg_match('#^https://(image\.)?cartelplanet\.in$#', $origin) && !preg_match('#^http://localhost(:\d+)?$#', $origin)) out(403, ['ok' => false, 'error' => 'Forbidden']);

$raw = file_get_contents('php://input', false, null, 0, 20000);
$in = json_decode($raw ?: '', true);
if (!is_array($in)) $in = $_POST;

// Honeypot: bots fill every field. Pretend success.
if (!empty($in['company_url'])) out(200, ['ok' => true]);

$clean = function ($v, int $max): string {
  $v = is_string($v) ? $v : '';
  $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v) ?? '';
  return trim(mb_substr($v, 0, $max));
};
$lead = [
  'time'     => date('c'),
  'name'     => $clean($in['name'] ?? '', 80),
  'phone'    => preg_replace('/[^\d+ ]/', '', $clean($in['phone'] ?? '', 20)) ?? '',
  'email'    => $clean($in['email'] ?? '', 120),
  'website'  => $clean($in['website'] ?? '', 200),
  'interest' => $clean($in['interest'] ?? '', 80),
  'message'  => $clean($in['message'] ?? '', 1000),
  'source'   => $clean($in['source'] ?? '', 60),
  'page'     => $clean($in['page'] ?? '', 120),
  'ip'       => $_SERVER['REMOTE_ADDR'] ?? '',
];
if (mb_strlen($lead['name']) < 2) out(422, ['ok' => false, 'error' => 'Please enter your name.']);
if (strlen(preg_replace('/\D/', '', $lead['phone'])) < 10) out(422, ['ok' => false, 'error' => 'Please enter a valid phone number.']);
if ($lead['email'] !== '' && !filter_var($lead['email'], FILTER_VALIDATE_EMAIL)) out(422, ['ok' => false, 'error' => 'Please check your email address.']);
if (($in['consent'] ?? '') !== 'yes') out(422, ['ok' => false, 'error' => 'Consent is required.']);

// Storage folder: one level above public_html if possible, else api/data (blocked by .htaccess).
$dir = dirname($_SERVER['DOCUMENT_ROOT'] ?? __DIR__) . '/private-leads';
if (!is_dir($dir) && !@mkdir($dir, 0700, true)) $dir = __DIR__ . '/data';
if (!is_dir($dir)) @mkdir($dir, 0700, true);

// Simple rate limit per IP.
$rl = $dir . '/rate-' . hash('sha256', $lead['ip']) . '.json';
$hits = is_file($rl) ? (json_decode((string)file_get_contents($rl), true) ?: []) : [];
$hits = array_values(array_filter($hits, fn($t) => $t > time() - 3600));
if (count($hits) >= MAX_PER_HOUR) out(429, ['ok' => false, 'error' => 'Too many requests']);
$hits[] = time();
@file_put_contents($rl, json_encode($hits), LOCK_EX);

// CSV copy (guard against spreadsheet formula injection).
$csv = $dir . '/leads.csv';
$isNew = !is_file($csv);
$fh = @fopen($csv, 'ab');
if ($fh) {
  flock($fh, LOCK_EX);
  if ($isNew) fputcsv($fh, array_keys($lead));
  $row = [];
  foreach ($lead as $k => $v) $row[] = ($k !== 'phone' && $k !== 'time' && preg_match('/^[=+\-@\t\r]/', $v)) ? "'" . $v : $v;
  fputcsv($fh, $row);
  flock($fh, LOCK_UN); fclose($fh);
}

// Email.
$subject = 'New lead: ' . $lead['interest'] . ' - ' . $lead['name'];
$body = "New registration from Image Tools\n\n";
foreach ($lead as $k => $v) if ($v !== '') $body .= str_pad(ucfirst($k) . ':', 10) . ' ' . $v . "\n";
$wa = preg_replace('/\D/', '', $lead['phone']);
if (strlen($wa) === 10) $wa = '91' . $wa;
$body .= "\nReply on WhatsApp: https://wa.me/" . $wa . "\n";
$headers = [
  'From: Cartel Planet Image Tools <' . LEAD_FROM . '>',
  'Content-Type: text/plain; charset=UTF-8',
];
if ($lead['email'] !== '') $headers[] = 'Reply-To: ' . str_replace(["\r", "\n"], '', $lead['email']);
$sent = @mail(LEAD_TO, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, implode("\r\n", $headers), '-f' . LEAD_FROM);

if (!$sent && !$fh) out(500, ['ok' => false, 'error' => 'Could not save']);
out(200, ['ok' => true]);
