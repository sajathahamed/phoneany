package com.batterymanager.receivers

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import com.batterymanager.services.SecurityService

class BootReceiver : BroadcastReceiver() {

    companion object {
        private const val TAG = "BootReceiver"
    }

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED ||
            intent.action == "android.intent.action.QUICKBOOT_POWERON" ||
            intent.action == Intent.ACTION_REBOOT) {
            
            Log.d(TAG, "Device booted, starting SecurityService")
            
            val serviceIntent = Intent(context, SecurityService::class.java).apply {
                action = SecurityService.ACTION_START
            }
            
            context.startForegroundService(serviceIntent)
        }
    }
}
