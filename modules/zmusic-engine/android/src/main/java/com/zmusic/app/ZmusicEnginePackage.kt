package com.zmusic.app

import android.app.Application
import android.content.Context
import com.zmusic.app.debug.BugLog
import expo.modules.core.interfaces.ApplicationLifecycleListener
import expo.modules.core.interfaces.Package

/** Sets the engine up in Application.onCreate, so the playback service can run without the UI. */
class ZmusicEnginePackage : Package {
    override fun createApplicationLifecycleListeners(context: Context): List<ApplicationLifecycleListener> =
        listOf(object : ApplicationLifecycleListener {
            override fun onCreate(application: Application) {
                BugLog.install(application)
                AppContainer.instance = AppContainer(application)
            }
        })
}
