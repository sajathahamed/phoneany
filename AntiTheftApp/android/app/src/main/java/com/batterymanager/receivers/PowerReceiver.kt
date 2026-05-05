package com.batterymanager.receivers

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.util.Log
import com.batterymanager.services.SecurityService
import java.util.Calendar

class PowerReceiver : BroadcastReceiver() {

    companion object {
        private const val TAG = "PowerReceiver"
        private const val PREFS_NAME = "security_settings"
        private const val KEY_CHARGER_TRIGGER_ENABLED = "charger_trigger_enabled"
        private const val KEY_CHARGER_START_HOUR = "charger_start_hour"
        private const val KEY_CHARGER_END_HOUR = "charger_end_hour"
    }

    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            Intent.ACTION_POWER_DISCONNECTED -> {
                Log.d(TAG, "Power disconnected")
                handlePowerDisconnected(context)
            }
            Intent.ACTION_POWER_CONNECTED -> {
                Log.d(TAG, "Power connected")
            }
        }
    }

    private fun handlePowerDisconnected(context: Context) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val isEnabled = prefs.getBoolean(KEY_CHARGER_TRIGGER_ENABLED, false)
        
        if (!isEnabled) {
            Log.d(TAG, "Charger trigger disabled")
            return
        }

        val startHour = prefs.getInt(KEY_CHARGER_START_HOUR, 23) // Default: 11 PM
        val endHour = prefs.getInt(KEY_CHARGER_END_HOUR, 6) // Default: 6 AM
        
        val currentHour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        
        // Check if current time is within the monitored hours
        val isWithinTimeRange = if (startHour > endHour) {
            // Overnight range (e.g., 23:00 to 06:00)
            currentHour >= startHour || currentHour < endHour
        } else {
            // Same day range
            currentHour in startHour until endHour
        }
        
        if (isWithinTimeRange) {
            Log.d(TAG, "Triggering capture - charger unplugged during monitored hours")
            
            val serviceIntent = Intent(context, SecurityService::class.java).apply {
                action = SecurityService.ACTION_TRIGGER_CAPTURE
                putExtra(SecurityService.EXTRA_TRIGGER_REASON, "charger_unplugged")
            }
            
            context.startForegroundService(serviceIntent)
        }
    }
}
