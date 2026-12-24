package com.aibuddy.lms.assessment;

import java.util.Locale;
import java.util.regex.Pattern;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class CertificateVerificationController {
    public static final String PDF_ROUTE = "/api/certificates/{id}";
    public static final String PARTNER_ORIGIN = "https://iic-iitkgp.vercel.app";
    public static final String LOCAL_ORIGIN = "http://127.0.0.1:8000";
    private static final Pattern ID = Pattern.compile("[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}");

    private final AcademicRecords records;

    CertificateVerificationController(AcademicRecords records) {
        this.records = records;
    }

    static String verificationUrl(String id) {
        return PARTNER_ORIGIN + "/verify-certificate/?id=" + id;
    }

    @GetMapping(value = PDF_ROUTE, produces = MediaType.APPLICATION_PDF_VALUE)
    ResponseEntity<byte[]> pdf(@PathVariable String id) {
        String normalized = id.toLowerCase(Locale.ROOT);
        if (!ID.matcher(normalized).matches()) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=certificate.pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(records.verifiedPdf(normalized));
    }
}
