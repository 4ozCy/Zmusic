package com.zmusic.app.update

import android.app.job.JobParameters
import android.app.job.JobService
import com.zmusic.app.AppContainer
import kotlinx.coroutines.Job

/** Android starts this a few times a day, also while the app is closed. See [Updater.checkInBackground]. */
class UpdateCheck : JobService() {
    private var check: Job? = null

    override fun onStartJob(params: JobParameters): Boolean {
        check = AppContainer.instance.updater.checkInBackground { jobFinished(params, false) }
        return true
    }

    /** Lost the connection. True: try again. */
    override fun onStopJob(params: JobParameters): Boolean {
        check?.cancel()
        return true
    }
}
