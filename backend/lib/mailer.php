<?php
declare(strict_types=1);

/**
 * Env-driven transactional email adapter (Resend HTTPS API or local PHP mail(), with $0 simulated fallback).
 */

function getMailerMode(): string
{
    if (trim((string) (getenv('RESEND_API_KEY') ?: '')) !== '') {
        return 'resend';
    }
    if (strtolower(trim((string) (getenv('SMTP_ENABLED') ?: ''))) === 'true') {
        return 'php_mail';
    }
    return 'simulated';
}

function sendTransactionalEmail(string $to, string $subject, string $textBody): array
{
    $mode = getMailerMode();
    $from = trim((string) (getenv('MAIL_FROM') ?: 'ParkWise BCP <noreply@parkwise-bcp.local>'));

    if ($mode === 'resend' && function_exists('curl_init')) {
        $apiKey = trim((string) getenv('RESEND_API_KEY'));
        $payload = json_encode([
            'from' => $from,
            'to' => [$to],
            'subject' => $subject,
            'text' => $textBody,
        ], JSON_UNESCAPED_SLASHES);
        $ch = curl_init('https://api.resend.com/emails');
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, (string) $payload);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_TIMEOUT, 6);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Authorization: Bearer ' . $apiKey,
            'Content-Type: application/json',
        ]);
        $resp = @curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $ch = null;
        return [
            'sent' => $resp !== false && $code >= 200 && $code < 300,
            'mode' => 'resend',
            'httpStatus' => $code,
        ];
    }

    if ($mode === 'php_mail' && function_exists('mail')) {
        $headers = "From: {$from}\r\nContent-Type: text/plain; charset=UTF-8\r\n";
        $ok = @mail($to, $subject, $textBody, $headers);
        return ['sent' => $ok, 'mode' => 'php_mail'];
    }

    return ['sent' => false, 'mode' => 'simulated'];
}
