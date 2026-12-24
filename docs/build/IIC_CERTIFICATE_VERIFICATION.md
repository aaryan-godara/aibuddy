# IIC certificate verification contract

| Surface | Behavior |
| --- | --- |
| New QR and clickable link | `https://iic-iitkgp.vercel.app/verify-certificate/?id=<existing verification UUID>` |
| Legacy AI Buddy QR page | Valid canonical UUID forwards to the same IIC page. Missing or malformed links never redirect. |
| Partner API | `GET /api/certificates/{id}`, `Accept: application/pdf`, no cookies. Returns the exact issued PDF, not a storage URL. |
| Origin policy | Only `https://iic-iitkgp.vercel.app`; `http://127.0.0.1:8000` is added under the local Spring profile only. Cross-origin support is not enabled on other endpoints. Requests without an allowed Origin are denied. |

| Response | Meaning |
| --- | --- |
| 200 | Original validated PDF with inline disposition and no-store. |
| 404 | Unknown or malformed verification UUID. |
| 410 | Revoked; also applies to certificates moved to history on reissue. |
| 503 | Known valid record but the issued PDF cannot be read or parsed; retry. A server-side failure can also produce 500. |

The Origin policy limits browser access, not non-browser impersonation: it is not a credential. Treat the unguessable UUID as the verification link's bearer value. Do not share it beyond the intended audience. Privileged download and issuance routes are unchanged.

Existing signed PDFs are not rewritten. An older printed AI Buddy QR retains its URL and forwards from the AI Buddy site once this frontend is deployed. There is no new schema. The separate IIC frontend must use the deployed AI Buddy API base with this path; this repository does not change its deployment.

Local verification passed: Maven unit tests and disposable MySQL issuance/reissue checked 200 original PDF bytes, 404, 410, missing-file 503 and origin restrictions. The running Vite proxy forwards the Spring CORS policy: partner and loopback development origin allowed for this route, only GET preflight allowed, no origin access on the course API. The external viewer itself was not redeployed or retested against a production AI Buddy API.
