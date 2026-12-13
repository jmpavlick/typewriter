module Test.TimeExt exposing (suite)

import Expect
import Fuzz
import Iso8601
import Json.Decode
import Json.Encode
import Test exposing (Test, describe, fuzz, test)
import Time
import Time.Ext


decode : String -> Result String Int
decode str =
    Json.Decode.decodeValue Time.Ext.decoder (Json.Encode.string str)
        |> Result.map Time.posixToMillis
        |> Result.mapError Json.Decode.errorToString


decodeWithIso8601 : String -> Result String Int
decodeWithIso8601 str =
    Json.Decode.decodeValue Iso8601.decoder (Json.Encode.string str)
        |> Result.map Time.posixToMillis
        |> Result.mapError Json.Decode.errorToString


sameAsIso8601 : String -> Test
sameAsIso8601 str =
    test ("\"" ++ str ++ "\"") <|
        \_ ->
            decode str
                |> Expect.equal (decodeWithIso8601 str)


suite : Test
suite =
    describe "Time.Ext.decoder"
        [ test "reads a UTC time with milliseconds" <|
            \_ ->
                decode "2026-03-04T05:06:07.089Z"
                    |> Expect.equal (Ok 1772600767089)
        , test "reads a UTC time without milliseconds" <|
            \_ ->
                decode "2026-03-04T05:06:07Z"
                    |> Expect.equal (Ok 1772600767000)
        , test "reads the start of 1970 as zero" <|
            \_ ->
                decode "1970-01-01T00:00:00.000Z"
                    |> Expect.equal (Ok 0)
        , test "fails on a value that is not a string" <|
            \_ ->
                Json.Decode.decodeValue Time.Ext.decoder (Json.Encode.int 0)
                    |> Expect.err
        , fuzz (Fuzz.intRange -62135596800000 253402300799999) "matches Iso8601 for any time in years 1 to 9999" <|
            \millis ->
                Iso8601.fromTime (Time.millisToPosix millis)
                    |> decode
                    |> Expect.equal (Ok millis)
        , fuzz (Fuzz.intRange -62135596800 253402300799) "matches Iso8601 for any whole second written without milliseconds" <|
            \seconds ->
                let
                    withoutMilliseconds : String
                    withoutMilliseconds =
                        String.dropRight 5 (Iso8601.fromTime (Time.millisToPosix (seconds * 1000))) ++ "Z"
                in
                decode withoutMilliseconds
                    |> Expect.equal (decodeWithIso8601 withoutMilliseconds)
        , describe "gives the same result as Iso8601.decoder for"
            (List.map sameAsIso8601
                [ "2024-02-29T23:59:59.999Z"
                , "2023-02-29T00:00:00.000Z"
                , "2100-02-29T00:00:00.000Z"
                , "2000-02-29T00:00:00.000Z"
                , "2026-04-31T00:00:00.000Z"
                , "2026-13-01T00:00:00.000Z"
                , "2026-00-10T00:00:00.000Z"
                , "2026-01-00T00:00:00.000Z"
                , "2026-01-01T24:00:00.000Z"
                , "2026-01-01T23:60:00.000Z"
                , "2026-01-01T23:59:60.000Z"
                , "0000-01-01T00:00:00.000Z"
                , "0001-01-01T00:00:00.000Z"
                , "1969-12-31T23:59:59.999Z"
                , "2026-+1-01T00:00:00.000Z"
                , "2026-01--1T00:00:00.000Z"
                , "2026-01-01T00:00:00.+12Z"
                , "2026-01-01T00:00:00.-12Z"
                , "2026-01-01 00:00:00.000Z"
                , "2026-01-01t00:00:00.000z"
                , "2026/01/01T00:00:00.000Z"
                , "2026-01-01T00:00:00,000Z"
                , "2026-01-01T00:00:00.000"
                , "2026-01-01T00:00:00.000+05:30"
                , "2026-01-01T00:00:00-06:00"
                , "2026-01-01T00:00:00.1Z"
                , "2026-01-01T00:00:00.123456Z"
                , "2026-01-01T00:00Z"
                , "2026-01-01"
                , "20260101T000000Z"
                , "٢٠٢٦-01-01T00:00:00.000Z"
                , "not a date"
                , ""
                ]
            )
        ]
