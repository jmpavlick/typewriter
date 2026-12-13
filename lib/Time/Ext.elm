module Time.Ext exposing (decoder)

{-| Decode an ISO 8601 date and time.

@docs decoder

-}

import Iso8601
import Json.Decode as D exposing (Decoder)
import Time


{-| Decode an ISO 8601 date and time to a `Time.Posix`, with the same results as
`Iso8601.decoder`.

A UTC time written as `2026-03-04T05:06:07.089Z` or `2026-03-04T05:06:07Z` is read by
position, which is several times faster than parsing it. Every other string goes to
`Iso8601.decoder`.

-}
decoder : Decoder Time.Posix
decoder =
    D.andThen
        (\str ->
            case fromUtcString str of
                Just posix ->
                    D.succeed posix

                Nothing ->
                    Iso8601.decoder
        )
        D.string


{-| Nothing for any string that is not a valid UTC time in one of the two fixed layouts.
-}
fromUtcString : String -> Maybe Time.Posix
fromUtcString str =
    case String.length str of
        24 ->
            if String.slice 19 20 str == "." && String.slice 23 24 str == "Z" then
                toPosix str (digits 20 23 str)

            else
                Nothing

        20 ->
            if String.slice 19 20 str == "Z" then
                toPosix str 0

            else
                Nothing

        _ ->
            Nothing


toPosix : String -> Int -> Maybe Time.Posix
toPosix str millisecond =
    if
        (String.slice 4 5 str == "-")
            && (String.slice 7 8 str == "-")
            && (String.slice 10 11 str == "T")
            && (String.slice 13 14 str == ":")
            && (String.slice 16 17 str == ":")
    then
        let
            year : Int
            year =
                digits 0 4 str

            month : Int
            month =
                digits 5 7 str

            day : Int
            day =
                digits 8 10 str

            hour : Int
            hour =
                digits 11 13 str

            minute : Int
            minute =
                digits 14 16 str

            second : Int
            second =
                digits 17 19 str
        in
        if
            (year >= 1)
                && (month >= 1 && month <= 12)
                && (day >= 1 && day <= daysInMonth year month)
                && (hour >= 0 && hour <= 23)
                && (minute >= 0 && minute <= 59)
                && (second >= 0 && second <= 59)
                && (millisecond >= 0)
        then
            Just
                (Time.millisToPosix
                    ((((daysSinceEpoch year month day * 24 + hour) * 60 + minute) * 60 + second) * 1000 + millisecond)
                )

        else
            Nothing

    else
        Nothing


{-| The number written in part of a string, or -1 when any character there is not a digit.
-}
digits : Int -> Int -> String -> Int
digits start end str =
    let
        part : String
        part =
            String.slice start end str
    in
    if String.all Char.isDigit part then
        Maybe.withDefault -1 (String.toInt part)

    else
        -1


daysInMonth : Int -> Int -> Int
daysInMonth year month =
    if month == 2 then
        if (modBy 4 year == 0) && (modBy 100 year /= 0 || modBy 400 year == 0) then
            29

        else
            28

    else if month == 4 || month == 6 || month == 9 || month == 11 then
        30

    else
        31


{-| Days from 1970-01-01 to a date in year 1 or later, counting the year from March so the
leap day falls at its end.
-}
daysSinceEpoch : Int -> Int -> Int -> Int
daysSinceEpoch year month day =
    let
        marchYear : Int
        marchYear =
            if month <= 2 then
                year - 1

            else
                year

        marchMonth : Int
        marchMonth =
            if month <= 2 then
                month + 9

            else
                month - 3

        era : Int
        era =
            marchYear // 400

        yearOfEra : Int
        yearOfEra =
            marchYear - era * 400

        dayOfYear : Int
        dayOfYear =
            (153 * marchMonth + 2) // 5 + day - 1

        dayOfEra : Int
        dayOfEra =
            yearOfEra * 365 + yearOfEra // 4 - yearOfEra // 100 + dayOfYear
    in
    era * 146097 + dayOfEra - 719468
