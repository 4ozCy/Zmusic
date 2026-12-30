package com.zmusic.app

import android.content.Context
import androidx.room.Room
import com.zmusic.app.data.LaufeyPicks
import com.zmusic.app.data.LibraryRepository
import com.zmusic.app.data.MediaStoreScanner
import com.zmusic.app.data.TrackFiles
import com.zmusic.app.data.ZmusicDatabase
import com.zmusic.app.extract.Extractor
import com.zmusic.app.playback.PlayerController
import com.zmusic.app.playback.VolumeShortcutStore
import com.zmusic.app.playback.eq.EqualizerStore
import com.zmusic.app.update.Updater

/** Manual dependency container. Small enough that Hilt would add more than it saves right now. */
class AppContainer(context: Context) {
    private val appContext = context.applicationContext

    private val database: ZmusicDatabase by lazy {
        Room.databaseBuilder(appContext, ZmusicDatabase::class.java, "zmusic.db")
            .addMigrations(ZmusicDatabase.MIGRATION_1_2, ZmusicDatabase.MIGRATION_2_3)
            .build()
    }

    /** Written by a song's options, read by the library scan. */
    val laufey: LaufeyPicks by lazy { LaufeyPicks(appContext) }

    val repository: LibraryRepository by lazy {
        LibraryRepository(database.trackDao(), MediaStoreScanner(appContext, laufey), TrackFiles(appContext), laufey)
    }

    val player: PlayerController by lazy { PlayerController(appContext) }

    /** Read by the playback service on the audio thread, written by the Sound screen. */
    val equalizer: EqualizerStore by lazy { EqualizerStore(appContext) }

    /** Written by Settings, read by the playback service. */
    val volumeShortcuts: VolumeShortcutStore by lazy { VolumeShortcutStore(appContext) }

    /** In-app updates from GitHub Releases. Also reached by the install result receiver. */
    val updater: Updater by lazy { Updater(appContext) }

    /** Audio from YouTube and SoundCloud links. Lives here so it goes on when its page closes. */
    val extractor: Extractor by lazy { Extractor(repository) }

    companion object {
        /** Set by [ZmusicEnginePackage] before anything else in the app runs. */
        lateinit var instance: AppContainer
            internal set
    }
}
