package com.aibuddy.lms.mail;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.stream.Collectors;

import jakarta.mail.MessagingException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

@Component
@ConditionalOnWebApplication
public class BrandedMail {
    private static final String LOGO_ID = "ai-buddy-logo";
    private static final ClassPathResource LOGO = new ClassPathResource("mail/ai-buddy-logo.png");

    private final JavaMailSender sender;
    private final String from;

    public BrandedMail(JavaMailSender sender, @Value("${ai-buddy.identity.from}") String from) {
        this.sender = sender;
        this.from = from;
    }

    public void send(String recipient, String subject, String body, URI link, String messageId)
            throws MessagingException {
        var message = sender.createMimeMessage();
        var helper = new MimeMessageHelper(message, MimeMessageHelper.MULTIPART_MODE_RELATED,
                StandardCharsets.UTF_8.name());
        helper.setFrom(from);
        helper.setTo(recipient);
        helper.setSubject(subject);
        helper.setText(body, html(body, link));
        helper.addInline(LOGO_ID, LOGO, "image/png");
        if (messageId != null) message.setHeader("Message-ID", messageId);
        sender.send(message);
    }

    private static String html(String body, URI link) {
        String content = body.lines().map(line -> {
            String escapedLine = HtmlUtils.htmlEscape(line, StandardCharsets.UTF_8.name());
            if (link != null && line.equals(link.toString())
                    && ("https".equals(link.getScheme()) || "http".equals(link.getScheme()))) {
                return "<a href=\"" + escapedLine + "\">" + escapedLine + "</a>";
            }
            return escapedLine;
        }).collect(Collectors.joining("<br>\n"));
        return """
                <!doctype html>
                <html lang="en"><body>
                <div style="max-width:600px;margin:0 auto;padding:24px;font:16px/1.55 Arial,sans-serif">
                  <img src="cid:%s" alt="AI Buddy" width="180" height="60"
                       style="display:block;background:#fff;margin-bottom:20px">
                  <div style="overflow-wrap:anywhere">%s</div>
                </div>
                </body></html>
                """.formatted(LOGO_ID, content);
    }
}
