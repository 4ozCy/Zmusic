package com.zmusic.app.data

import androidx.room.Database
import androidx.room.RoomDatabase
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase

// Schema export is off for now; turn it on before the schema grows further.
@Database(entities = [TrackEntity::class], version = 3, exportSchema = false)
abstract class ZmusicDatabase : RoomDatabase() {
    abstract fun trackDao(): TrackDao

    companion object {
        /** Version 2 stores each file's name, for renaming. The next scan fills it in. */
        val MIGRATION_1_2 = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL("ALTER TABLE tracks ADD COLUMN fileName TEXT")
            }
        }

        /** Version 3 stores each song's place on its album. The next scan fills it in. */
        val MIGRATION_2_3 = object : Migration(2, 3) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL("ALTER TABLE tracks ADD COLUMN trackNumber INTEGER NOT NULL DEFAULT 0")
            }
        }
    }
}
