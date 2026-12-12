module Gen.Time.Ext exposing ( moduleName_, decoder, values_ )

{-|
# Generated bindings for Time.Ext

@docs moduleName_, decoder, values_
-}


import Elm
import Elm.Annotation as Type


{-| The name of this module. -}
moduleName_ : List String
moduleName_ =
    [ "Time", "Ext" ]


{-| {-| Decode an ISO 8601 date and time to a `Time.Posix`, with the same results as
`Iso8601.decoder`.

A UTC time written as `2026-03-04T05:06:07.089Z` or `2026-03-04T05:06:07Z` is read by
position, which is several times faster than parsing it. Every other string goes to
`Iso8601.decoder`.

-}

decoder: Json.Decode.Decoder Time.Posix
-}
decoder : Elm.Expression
decoder =
    Elm.value
        { importFrom = [ "Time", "Ext" ]
        , name = "decoder"
        , annotation =
            Just
                (Type.namedWith
                     [ "Json", "Decode" ]
                     "Decoder"
                     [ Type.namedWith [ "Time" ] "Posix" [] ]
                )
        }


values_ : { decoder : Elm.Expression }
values_ =
    { decoder =
        Elm.value
            { importFrom = [ "Time", "Ext" ]
            , name = "decoder"
            , annotation =
                Just
                    (Type.namedWith
                         [ "Json", "Decode" ]
                         "Decoder"
                         [ Type.namedWith [ "Time" ] "Posix" [] ]
                    )
            }
    }