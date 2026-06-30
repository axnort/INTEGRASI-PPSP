<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class TemporaryPasswordKesiswaanMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $nama,
        public string $jenisAkun,
        public string $tempPassword
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Reset Password '.$this->jenisAkun.' - Password Sementara Anda',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.temporary-password-kesiswaan',
        );
    }
}
