package com.batterymanager.modules

import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.provider.MediaStore
import android.util.Base64
import android.util.Log
import com.batterymanager.receivers.AuthFailReceiver
import com.batterymanager.services.SecurityService
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.File
import java.io.FileInputStream

class SecurityServiceModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    companion object {
        private const val TAG = "SecurityServiceModule"
        private const val PREFS_NAME = "security_settings"
    }

    override fun getName(): String = "SecurityServiceModule"

    init {
        // Set up capture callback
        SecurityService.captureCallback = { base64Image, reason, lat, lng, battery, network, ip ->
            sendCaptureEvent(base64Image, reason, lat, lng, battery, network, ip)
        }
    }

    private fun sendCaptureEvent(
        base64Image: String,
        reason: String,
        lat: Double,
        lng: Double,
        battery: Int,
        network: String,
        ip: String
    ) {
        val params = Arguments.createMap().apply {
            putString("photo", base64Image)
            putString("triggerReason", reason)
            putDouble("latitude", lat)
            putDouble("longitude", lng)
            putInt("batteryLevel", battery)
            putString("networkInfo", network)
            putString("deviceIp", ip)
        }
        
        reactContext
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            .emit("onCapture", params)
    }

    @ReactMethod
    fun startService(promise: Promise) {
        try {
            val intent = Intent(reactContext, SecurityService::class.java).apply {
                action = SecurityService.ACTION_START
            }
            reactContext.startForegroundService(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            Log.e(TAG, "Error starting service", e)
            promise.reject("START_ERROR", e.message)
        }
    }

    @ReactMethod
    fun stopService(promise: Promise) {
        try {
            val intent = Intent(reactContext, SecurityService::class.java).apply {
                action = SecurityService.ACTION_STOP
            }
            reactContext.stopService(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            Log.e(TAG, "Error stopping service", e)
            promise.reject("STOP_ERROR", e.message)
        }
    }

    @ReactMethod
    fun isServiceRunning(promise: Promise) {
        promise.resolve(SecurityService.isRunning)
    }

    @ReactMethod
    fun triggerCapture(reason: String, promise: Promise) {
        try {
            val intent = Intent(reactContext, SecurityService::class.java).apply {
                action = SecurityService.ACTION_TRIGGER_CAPTURE
                putExtra(SecurityService.EXTRA_TRIGGER_REASON, reason)
            }
            reactContext.startForegroundService(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            Log.e(TAG, "Error triggering capture", e)
            promise.reject("TRIGGER_ERROR", e.message)
        }
    }

    @ReactMethod
    fun setTriggerEnabled(triggerType: String, enabled: Boolean, promise: Promise) {
        try {
            val prefs = reactContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val key = when (triggerType) {
                "wrongPin" -> "wrong_pin_trigger_enabled"
                "simChange" -> "sim_trigger_enabled"
                "chargerUnplugged" -> "charger_trigger_enabled"
                else -> throw IllegalArgumentException("Unknown trigger type: $triggerType")
            }
            prefs.edit().putBoolean(key, enabled).apply()
            promise.resolve(true)
        } catch (e: Exception) {
            Log.e(TAG, "Error setting trigger", e)
            promise.reject("SET_TRIGGER_ERROR", e.message)
        }
    }

    @ReactMethod
    fun getTriggerEnabled(triggerType: String, promise: Promise) {
        try {
            val prefs = reactContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val key = when (triggerType) {
                "wrongPin" -> "wrong_pin_trigger_enabled"
                "simChange" -> "sim_trigger_enabled"
                "chargerUnplugged" -> "charger_trigger_enabled"
                else -> throw IllegalArgumentException("Unknown trigger type: $triggerType")
            }
            val enabled = prefs.getBoolean(key, triggerType == "wrongPin") // wrongPin enabled by default
            promise.resolve(enabled)
        } catch (e: Exception) {
            Log.e(TAG, "Error getting trigger", e)
            promise.reject("GET_TRIGGER_ERROR", e.message)
        }
    }

    @ReactMethod
    fun setChargerHours(startHour: Int, endHour: Int, promise: Promise) {
        try {
            val prefs = reactContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            prefs.edit()
                .putInt("charger_start_hour", startHour)
                .putInt("charger_end_hour", endHour)
                .apply()
            promise.resolve(true)
        } catch (e: Exception) {
            Log.e(TAG, "Error setting charger hours", e)
            promise.reject("SET_HOURS_ERROR", e.message)
        }
    }

    @ReactMethod
    fun requestDeviceAdmin(promise: Promise) {
        try {
            val componentName = ComponentName(reactContext, AuthFailReceiver::class.java)
            val intent = Intent(DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN).apply {
                putExtra(DevicePolicyManager.EXTRA_DEVICE_ADMIN, componentName)
                putExtra(
                    DevicePolicyManager.EXTRA_ADD_EXPLANATION,
                    "Enable to detect unauthorized access attempts"
                )
                flags = Intent.FLAG_ACTIVITY_NEW_TASK
            }
            reactContext.startActivity(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            Log.e(TAG, "Error requesting device admin", e)
            promise.reject("ADMIN_ERROR", e.message)
        }
    }

    @ReactMethod
    fun isDeviceAdminActive(promise: Promise) {
        try {
            val devicePolicyManager = reactContext.getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
            val componentName = ComponentName(reactContext, AuthFailReceiver::class.java)
            promise.resolve(devicePolicyManager.isAdminActive(componentName))
        } catch (e: Exception) {
            promise.reject("CHECK_ADMIN_ERROR", e.message)
        }
    }

    @ReactMethod
    fun getRecentPhotos(count: Int, promise: Promise) {
        try {
            val photos = Arguments.createArray()
            val projection = arrayOf(
                MediaStore.Images.Media._ID,
                MediaStore.Images.Media.DATA,
                MediaStore.Images.Media.DATE_ADDED
            )
            
            val cursor = reactContext.contentResolver.query(
                MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                projection,
                null,
                null,
                "${MediaStore.Images.Media.DATE_ADDED} DESC"
            )
            
            cursor?.use {
                var retrieved = 0
                while (it.moveToNext() && retrieved < count) {
                    val path = it.getString(it.getColumnIndexOrThrow(MediaStore.Images.Media.DATA))
                    val file = File(path)
                    
                    if (file.exists()) {
                        val bytes = FileInputStream(file).use { fis ->
                            fis.readBytes()
                        }
                        val base64 = Base64.encodeToString(bytes, Base64.NO_WRAP)
                        photos.pushString(base64)
                        retrieved++
                    }
                }
            }
            
            promise.resolve(photos)
        } catch (e: Exception) {
            Log.e(TAG, "Error getting recent photos", e)
            promise.reject("PHOTOS_ERROR", e.message)
        }
    }

    @ReactMethod
    fun addListener(eventName: String) {
        // Required for event emitter
    }

    @ReactMethod
    fun removeListeners(count: Int) {
        // Required for event emitter
    }
}
