package com.khooeee.birdsong.network

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import java.net.InetAddress
import java.net.UnknownHostException
import okhttp3.Dns

/**
 * Finds a Mac by its `.local` name. Android doesn't look those up while a VPN such as Tailscale is on, so this asks
 * the Wi-Fi itself, then falls back to the address the Mac had when its link was copied. A wrong address is harmless:
 * `PinnedCertificate` refuses anything but the paired Mac.
 */
class LocalNetworkDns(private val savedAddress: String?) : Dns {
    override fun lookup(hostname: String): List<InetAddress> {
        val named = localNetworks().firstNotNullOfOrNull { network ->
            runCatching { network.getAllByName(hostname).toList() }.getOrNull()?.takeIf { it.isNotEmpty() }
        }
        val saved = savedAddress?.let { runCatching { InetAddress.getByName(it) }.getOrNull() }
        val addresses = (named.orEmpty() + listOfNotNull(saved)).distinct()
        return addresses.ifEmpty { throw UnknownHostException("Couldn't find your Mac on this network.") }
    }

    /** Wi-Fi and Ethernet, whether or not a VPN covers them. */
    @Suppress("DEPRECATION")
    private fun localNetworks(): List<Network> {
        val connectivity = connectivity ?: return emptyList()
        return connectivity.allNetworks.filter { network ->
            val capabilities = connectivity.getNetworkCapabilities(network)
            capabilities != null && capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN) &&
                (capabilities.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ||
                    capabilities.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET))
        }
    }

    companion object {
        @Volatile
        private var connectivity: ConnectivityManager? = null

        /** Call when the app starts, before any client is made. */
        fun start(context: Context) {
            connectivity = context.getSystemService(ConnectivityManager::class.java)
        }
    }
}
