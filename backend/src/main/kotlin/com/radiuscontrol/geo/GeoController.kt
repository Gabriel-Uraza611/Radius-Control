package com.radiuscontrol.geo

import com.radiuscontrol.alert.QuadrantDto
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

@RestController
class GeoController(private val geocoder: ReverseGeocodeService, private val quadrants: QuadrantRepository) {

    @GetMapping("/api/geo/reverse")
    fun reverse(@RequestParam lat: Double, @RequestParam lng: Double): ReverseGeocodeResult {
        require(lat in -90.0..90.0 && lng in -180.0..180.0) { "Coordenadas inválidas" }
        return geocoder.reverse(lat, lng)
    }

    @GetMapping("/api/quadrants")
    fun quadrants(): List<QuadrantDto> = quadrants.findAll()
}
