module Test.StrictOptionals exposing (suite)

{-| optional and nullable decoders are lenient about ABSENCE, never about MALFORMED data:

  - an absent optional key decodes to `Nothing`
  - a `null` value decodes to `Nothing`
  - a present, valid value decodes to `Just value`
  - a present, non-null, invalid value FAILS the decode

-}

import Expect
import IntegrationTests.EnumRecordToplevel
import IntegrationTests.NullableNumber
import IntegrationTests.OptString
import IntegrationTests.StrictOptionals
import Json.Decode as D
import Test exposing (Test, describe, test)
import Time


decodes : String -> D.Decoder a -> String -> a -> Test
decodes name decoder json expected =
    test name <|
        \_ ->
            Expect.equal (Ok expected) (D.decodeString decoder json)


fails : String -> D.Decoder a -> String -> Test
fails name decoder json =
    test name <|
        \_ ->
            case D.decodeString decoder json of
                Ok _ ->
                    Expect.fail ("expected a decode error for " ++ json)

                Err _ ->
                    Expect.pass


suite : Test
suite =
    describe "optional and nullable decoders fail on malformed values"
        [ describe "optional object field (keyed)"
            [ decodes "absent key is Nothing"
                IntegrationTests.StrictOptionals.decoder
                """{ "note": null, "label": null }"""
                { hours = Nothing, note = Nothing, label = Nothing }
            , decodes "null value is Nothing"
                IntegrationTests.StrictOptionals.decoder
                """{ "hours": null, "note": null, "label": null }"""
                { hours = Nothing, note = Nothing, label = Nothing }
            , decodes "valid value is Just"
                IntegrationTests.StrictOptionals.decoder
                """{ "hours": { "opens_at": "2023-11-14T22:13:20.000Z" }, "note": "n", "label": "l" }"""
                { hours = Just { opensAt = Time.millisToPosix 1700000000000 }, note = Just "n", label = Just "l" }
            , fails "malformed nested value fails"
                IntegrationTests.StrictOptionals.decoder
                """{ "hours": { "opens_at": "not a timestamp" }, "note": null, "label": null }"""
            , fails "wrong-typed value fails"
                IntegrationTests.StrictOptionals.decoder
                """{ "hours": 42, "note": null, "label": null }"""
            ]
        , describe "nullable object field"
            [ fails "malformed value fails"
                IntegrationTests.StrictOptionals.decoder
                """{ "note": 42, "label": null }"""
            , fails "malformed optional-nullable value fails"
                IntegrationTests.StrictOptionals.decoder
                """{ "note": null, "label": false }"""
            ]
        , describe "toplevel optional / nullable value"
            [ decodes "opt string, null is Nothing" IntegrationTests.OptString.decoder "null" Nothing
            , decodes "opt string, valid is Just" IntegrationTests.OptString.decoder "\"hi\"" (Just "hi")
            , fails "opt string, malformed fails" IntegrationTests.OptString.decoder "42"
            , decodes "nullable number, null is Nothing" IntegrationTests.NullableNumber.decoder "null" Nothing
            , fails "nullable number, malformed fails" IntegrationTests.NullableNumber.decoder "\"1.5\""
            ]
        , describe "optional enum record values"
            [ decodes "absent and null keys are Nothing"
                IntegrationTests.EnumRecordToplevel.decoder
                """{ "left": null }"""
                { left = Nothing, right = Nothing }
            , decodes "valid value is Just"
                IntegrationTests.EnumRecordToplevel.decoder
                """{ "left": { "n": 1 } }"""
                { left = Just { n = 1 }, right = Nothing }
            , fails "malformed value fails"
                IntegrationTests.EnumRecordToplevel.decoder
                """{ "left": { "n": "one" } }"""
            ]
        ]
