package com.khooeee.birdsong.network

import android.annotation.SuppressLint
import java.security.MessageDigest
import java.security.cert.CertificateException
import java.security.cert.X509Certificate
import javax.net.ssl.SSLContext
import javax.net.ssl.X509TrustManager
import okhttp3.OkHttpClient
import okio.ByteString.Companion.toByteString

/**
 * Trusts only the certificate whose fingerprint came in the pairing link, since no public authority can vouch for a
 * Mac on the local network. Any other one is refused before the token is sent.
 */
@SuppressLint("CustomX509TrustManager")
class PinnedCertificate(sha256: String) : X509TrustManager {
    /** Unpadded base64url of the certificate's SHA-256. */
    private val expected = sha256.trimEnd('=')

    override fun checkServerTrusted(chain: Array<out X509Certificate>?, authType: String?) {
        val certificate = chain?.firstOrNull() ?: throw CertificateException("The Mac sent no certificate.")
        val actual = MessageDigest.getInstance("SHA-256").digest(certificate.encoded).toByteString().base64Url().trimEnd('=')
        if (actual != expected) {
            throw CertificateException(
                "This isn't the Mac you paired with, or its certificate changed. Copy a new link from Birdsong's Settings.",
            )
        }
    }

    override fun checkClientTrusted(chain: Array<out X509Certificate>?, authType: String?) {
        throw CertificateException("Birdsong is never a server.")
    }

    override fun getAcceptedIssuers(): Array<X509Certificate> = emptyArray()

    fun applyTo(builder: OkHttpClient.Builder): OkHttpClient.Builder {
        val context = SSLContext.getInstance("TLS").apply { init(null, arrayOf(this@PinnedCertificate), null) }
        return builder.sslSocketFactory(context.socketFactory, this)
            // The fingerprint names the Mac; its network name can change.
            .hostnameVerifier { _, _ -> true }
    }
}
