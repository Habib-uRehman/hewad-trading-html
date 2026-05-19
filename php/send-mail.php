<?php
/**
 * Hewad Trading — Quotation Request Mail Handler
 *
 * Receives the quotation form submission, validates fields, sanitises input,
 * blocks honeypot spam, and dispatches a formatted email to info@hewadtrading.com.
 *
 * Returns JSON: { success: bool, message: string }
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------
const RECIPIENT_EMAIL = 'info@hewadtrading.com';
const SITE_NAME       = 'Hewad Trading';
const RATE_LIMIT_SEC  = 30; // min seconds between submissions per IP (session-based)

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function respond(bool $success, string $message, int $code = 200): void {
    http_response_code($code);
    echo json_encode(['success' => $success, 'message' => $message]);
    exit;
}

function clean(string $value): string {
    $value = trim($value);
    $value = stripslashes($value);
    // Strip header-injection attempts
    $value = preg_replace('/[\r\n]+/', ' ', $value) ?? '';
    return htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
}

function field(string $key): string {
    return isset($_POST[$key]) && is_string($_POST[$key]) ? clean($_POST[$key]) : '';
}

// ---------------------------------------------------------------------------
// Method guard
// ---------------------------------------------------------------------------
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(false, 'Invalid request method.', 405);
}

// ---------------------------------------------------------------------------
// Honeypot anti-spam (hidden "website" field must be empty)
// ---------------------------------------------------------------------------
if (!empty($_POST['website'] ?? '')) {
    // Pretend success so bots don't retry
    respond(true, 'Thank you. Your request has been received.');
}

// ---------------------------------------------------------------------------
// Rate-limit via session
// ---------------------------------------------------------------------------
if (session_status() === PHP_SESSION_NONE) {
    @session_start();
}
$now = time();
if (isset($_SESSION['last_quote_at']) && ($now - (int) $_SESSION['last_quote_at']) < RATE_LIMIT_SEC) {
    respond(false, 'Please wait a moment before submitting again.', 429);
}

// ---------------------------------------------------------------------------
// Collect & validate fields
// ---------------------------------------------------------------------------
$fullName = field('fullName');
$company  = field('company');
$country  = field('country');
$email    = field('email');
$phone    = field('phone');
$riceType = field('riceType');
$quantity = field('quantity');
$message  = field('message');

$errors = [];

if ($fullName === '' || mb_strlen($fullName) < 2) {
    $errors[] = 'Full name is required.';
}
if ($country === '') {
    $errors[] = 'Country is required.';
}
if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors[] = 'A valid email address is required.';
}
if ($phone === '' || !preg_match('/^[\d\s+()\-]{7,}$/', $phone)) {
    $errors[] = 'A valid phone number is required.';
}
if ($riceType === '') {
    $errors[] = 'Please select a rice type.';
}
if ($quantity === '') {
    $errors[] = 'Quantity is required.';
}
if ($message === '' || mb_strlen($message) < 10) {
    $errors[] = 'Please provide a message of at least 10 characters.';
}

if ($errors) {
    respond(false, implode(' ', $errors), 422);
}

// ---------------------------------------------------------------------------
// Build email
// ---------------------------------------------------------------------------
$subject = '[Quotation Request] ' . $fullName . ($company !== '' ? ' — ' . $company : '');

$body  = "New quotation request received via hewadtrading.com\n";
$body .= "----------------------------------------------------\n\n";
$body .= "Full Name      : {$fullName}\n";
$body .= "Company        : " . ($company !== '' ? $company : '—') . "\n";
$body .= "Country        : {$country}\n";
$body .= "Email          : {$email}\n";
$body .= "Phone          : {$phone}\n";
$body .= "Rice Type      : {$riceType}\n";
$body .= "Quantity       : {$quantity}\n\n";
$body .= "Message\n";
$body .= "----------------------------------------------------\n";
$body .= wordwrap($message, 78, "\n", true) . "\n\n";
$body .= "----------------------------------------------------\n";
$body .= "Submitted: " . date('Y-m-d H:i:s') . " (server time)\n";
$body .= "IP       : " . ($_SERVER['REMOTE_ADDR'] ?? 'unknown') . "\n";

$headers   = [];
$headers[] = 'From: ' . SITE_NAME . ' <no-reply@hewadtrading.com>';
$headers[] = 'Reply-To: ' . $fullName . ' <' . $email . '>';
$headers[] = 'X-Mailer: PHP/' . phpversion();
$headers[] = 'MIME-Version: 1.0';
$headers[] = 'Content-Type: text/plain; charset=UTF-8';

// ---------------------------------------------------------------------------
// Send
// ---------------------------------------------------------------------------
$sent = @mail(RECIPIENT_EMAIL, $subject, $body, implode("\r\n", $headers));

if (!$sent) {
    respond(
        false,
        'We could not send your request right now. Please email info@hewadtrading.com directly.',
        500
    );
}

$_SESSION['last_quote_at'] = $now;

respond(
    true,
    'Thank you. Your quotation request has been received — our trade desk will respond within one business day.'
);
