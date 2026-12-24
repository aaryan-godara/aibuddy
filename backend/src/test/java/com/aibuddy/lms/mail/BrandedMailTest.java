package com.aibuddy.lms.mail;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.net.URI;
import java.util.Properties;

import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import jakarta.mail.internet.MimeMultipart;
import org.junit.jupiter.api.Test;
import org.springframework.mail.javamail.JavaMailSender;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class BrandedMailTest {
    @Test
    void rendersAnInlineLogoAndEscapedHtmlWithoutChangingThePlainText() throws Exception {
        var session = Session.getInstance(new Properties());
        var message = new MimeMessage(session);
        var sender = mock(JavaMailSender.class);
        when(sender.createMimeMessage()).thenReturn(message);
        var mail = new BrandedMail(sender, "sender@example.invalid");
        var link = URI.create("https://lms.example.invalid/verify-email#a=1&b=2");
        String body = "Open this one-time link:\n" + link + "\n\nSample <b>content</b> & café.";
        String id = "<notification-42@lms.example.invalid>";

        mail.send("student@example.invalid", "AI Buddy update", body, link, id);

        verify(sender).send(message);
        assertThat(message.getMessageID()).isEqualTo(id);
        message.saveChanges();
        var bytes = new ByteArrayOutputStream();
        message.writeTo(bytes);
        var delivered = new MimeMessage(session, new ByteArrayInputStream(bytes.toByteArray()));
        assertThat(delivered.getFrom()[0].toString()).isEqualTo("sender@example.invalid");
        assertThat(delivered.getAllRecipients()[0].toString()).isEqualTo("student@example.invalid");
        assertThat(delivered.getSubject()).isEqualTo("AI Buddy update");
        assertThat(delivered.isMimeType("multipart/related")).isTrue();
        var related = (MimeMultipart) delivered.getContent();
        var alternatives = (MimeMultipart) related.getBodyPart(0).getContent();
        assertThat(alternatives.getBodyPart(0).isMimeType("text/plain")).isTrue();
        assertThat(alternatives.getBodyPart(0).getContent().toString().replace("\r\n", "\n")).isEqualTo(body);
        assertThat(alternatives.getBodyPart(1).isMimeType("text/html")).isTrue();
        assertThat(alternatives.getBodyPart(1).getContent().toString())
                .contains("src=\"cid:ai-buddy-logo\"", "alt=\"AI Buddy\"",
                        "href=\"https://lms.example.invalid/verify-email#a=1&amp;b=2\"",
                        "Sample &lt;b&gt;content&lt;/b&gt; &amp; café.")
                .doesNotContain("<b>content</b>");
        var logo = related.getBodyPart(1);
        assertThat(logo.isMimeType("image/png")).isTrue();
        assertThat(logo.getHeader("Content-ID")).containsExactly("<ai-buddy-logo>");
        assertThat(logo.getDisposition()).isEqualTo("inline");
        try (var logoStream = logo.getInputStream()) {
            assertThat(logoStream.readNBytes(8))
                    .containsExactly(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
        }
    }
}
