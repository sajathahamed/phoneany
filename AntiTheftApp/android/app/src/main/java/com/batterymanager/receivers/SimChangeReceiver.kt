package com.batterymanager.receivers

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.telephony.TelephonyManager
import android.util.Log
import com.batterymanager.services.SecurityService

class SimChangeReceiver : BroadcastReceiver() {

    companion object {
        private const val TAG = "SimChangeReceiver"
        private const val PREFS_NAME = "security_settings"
        private const val KEY_SIM_TRIGGER_ENABLED = "sim_trigger_enabled"
        private const val KEY_ORIGINAL_SIM_SERIAL = "original_sim_serial"
    }

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == "android.intent.action.SIM_STATE_CHANGED") {
            val simState = intent.getStringExtra("ss")
            Log.d(TAG, "SIM state changed: $simState")
            
            if (simState == "READY") {
                handleSimReady(context)
            }
        }
    }

    private fun handleSimReady(context: Context) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val isEnabled = prefs.getBoolean(KEY_SIM_TRIGGER_ENABLED, false)
        
        if (!isEnabled) {
            Log.d(TAG, "SIM trigger disabled")
            return
        }

        try {
            val telephonyManager = context.getSystemService(Context.TELEPHONY_SERVICE) as TelephonyManager
            val currentSimSerial = telephonyManager.simSerialNumber
            val originalSimSerial = prefs.getString(KEY_ORIGINAL_SIM_SERIAL, null)
            
            if (originalSimSerial == null) {
                // First time setup - store current SIM
                prefs.edit().putString(KEY_ORIGINAL_SIM_SERIAL, currentSimSerial).apply()
                Log.d(TAG, "Original SIM serial stored")
            } else if (currentSimSerial != originalSimSerial) {
                // SIM changed!
                Log.d(TAG, "SIM card changed! Triggering capture")
                
                val serviceIntent = Intent(context, SecurityService::class.java).apply {
                    action = SecurityService.ACTION_TRIGGER_CAPTURE
                    putExtra(SecurityService.EXTRA_TRIGGER_REASON, "sim_changed")
                }
                
                context.startForegroundService(serviceIntent)
            }
        } catch (e: SecurityException) {
            Log.e(TAG, "Permission denied for SIM serial", e)
        }
    }
}
