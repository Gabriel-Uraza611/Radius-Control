package com.radiuscontrol.shared.error

/** Business conflict (duplicate email, repeated report): answered with 409. */
class ConflictException(message: String) : RuntimeException(message)
