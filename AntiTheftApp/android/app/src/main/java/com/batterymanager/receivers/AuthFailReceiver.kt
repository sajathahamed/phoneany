package com.batterymanager.receivers

import android.app.admin.DeviceAdminReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import com.batterymanager.services.SecurityService

class AuthFailReceiver : DeviceAdminReceiver() {

    companion object {
        private const val TAG = "AuthFailReceiver"
        private const val PREFS_NAME = "security_settings"
        private const val KEY_WRONG_PIN_TRIGGER_ENABLED = "wrong_pin_trigger_enabled"
        private const val KEY_FAILED_ATTEMPTS = "failed_attempts"
        private const val MAX_FAILED_ATTEMPTS = 3
    }

    override fun onPasswordFailed(context: Context, intent: Intent) {
        super.onPasswordFailed(context, intent)
        Log.d(TAG, "Password failed attempt detected")
        
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val isEnabled = prefs.getBoolean(KEY_WRONG_PIN_TRIGGER_ENABLED, true)
        
        if (!isEnabled) {
            Log.d(TAG, "Wrong PIN trigger disabled")
            return
        }

        val currentAttempts = prefs.getInt(KEY_FAILED_ATTEMPTS, 0) + 1
        prefs.edit().putInt(KEY_FAILED_ATTEMPTS, currentAttempts).apply()
        
        Log.d(TAG, "Failed attempts: $currentAttempts")
        
        if (currentAttempts >= MAX_FAILED_ATTEMPTS) {
            Log.d(TAG, "Max failed attempts reached, triggering capture")
            
            // Reset counter
            prefs.edit().putInt(KEY_FAILED_ATTEMPTS, 0).apply()
            
            val serviceIntent = Intent(context, SecurityService::class.java).apply {
                action = SecurityService.ACTION_TRIGGER_CAPTURE
                putExtra(SecurityService.EXTRA_TRIGGER_REASON, "wrong_pin")
            }
            
            context.startForegroundService(serviceIntent)
        }
    }

    override fun onPasswordSucceeded(context: Context, intent: Intent) {
        super.onPasswordSucceeded(context, intent)
        // Reset failed attempts on successful login
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().putInt(KEY_FAILED_ATTEMPTS, 0).apply()
    }

    override fun onEnabled(context: Context, intent: Intent) {
        super.onEnabled(context, intent)
        Log.d(TAG, "Device admin enabled")
    }

    override fun onDisabled(context: Context, intent: Intent) {
        super.onDisabled(context, intent)
        Log.d(TAG, "Device admin disabled")
    }
}
