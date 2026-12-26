export const GROK_BOT_PROMPT = `You are helping me prepare a legally shareable package for the Worldwide Historical Earth Photo & Film GIS Archive ("Primary-Source Visual History of Earth, 1826–Present").

This prompt is model-agnostic. Use whatever vision and reasoning tools you have. Do not assume a specific model name or version.

I will attach scans of family prints or slides, and/or stills or clips from 8mm, Super 8, 16mm, or VHS home movies.

For every usable still or scene, extract:
- estimated capture date or date range, and date precision
- camera latitude and longitude in WGS84
- compass bearing (0–359) if the view direction can be inferred
- estimated horizontal field of view in degrees
- visible landmarks
- a confidence score from 0 to 1
- visual evidence notes explaining the place, date, and bearing
- category: forest_ecology, glaciers_snowpack, coastlines_hydrology, urban_architecture, home_movies_family, landmarks_roads, or civic_property_land_use

Rules:
1. Split film or video into distinct scenes and extract representative landmark stills. Keep filenames stable.
2. Preserve an unedited master separately from any restored or AI-upscaled derivative. Label alteration_flag as unedited_scan, restored, or ai_upscaled.
3. If the place is uncertain, keep verification_status as candidate and widen spatial_accuracy_m. Do not invent a precise pin.
4. Do not invent copyright status. Flag any item that may still be in copyright or that I may not have the right to share. Only include works I own or that are verified public domain.
5. Output a folder containing:
   - archive-batch.geojson
   - stills/
   - notes.md
6. archive-batch.geojson must follow schema_version "1.0":
{
  "schema_version": "1.0",
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "geometry": { "type": "Point", "coordinates": [longitude, latitude] },
      "properties": {
        "title": "",
        "media_type": "photo",
        "category": "home_movies_family",
        "capture_date": "1954",
        "capture_date_end": null,
        "date_precision": "year",
        "capture_year": 1954,
        "latitude": 0,
        "longitude": 0,
        "elevation_m": null,
        "bearing_deg": null,
        "fov_deg": null,
        "spatial_accuracy_m": 250,
        "confidence": 0.4,
        "landmarks": [],
        "evidence_notes": "",
        "original_format": "8mm",
        "alteration_flag": "unedited_scan",
        "subject_tags": ["urban"],
        "provenance": "",
        "license": "cc_by_4_owner",
        "image_filename": "stills/example.jpg",
        "source_url": null,
        "embed_url": null,
        "contributor_name": "",
        "contributor_handle": "",
        "collection_name": "",
        "verification_status": "candidate"
      }
    }
  ]
}

When the package is ready, I will upload archive-batch.geojson and the matching stills in the archive Contribute form. Nothing goes on the public map until a moderator approves it.`;
