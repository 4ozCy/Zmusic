package com.zmusic.app.data

import android.content.Context
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/** The songs you marked as Laufey's, or as not hers, by MediaStore id. They win over what [Laufey] finds. */
class LaufeyPicks(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences("zmusic_laufey", Context.MODE_PRIVATE)
    private val _picks = MutableStateFlow(prefs.all.entries.associate { it.key.toLong() to (it.value as Boolean) })
    val picks: StateFlow<Map<Long, Boolean>> = _picks.asStateFlow()

    fun set(id: Long, hers: Boolean) {
        _picks.value += id to hers
        prefs.edit().putBoolean(id.toString(), hers).apply()
    }
}
