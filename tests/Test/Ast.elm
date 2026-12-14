module Test.Ast exposing (suite)

import Ast exposing (Value(..))
import Dict
import Expect
import Json.Decode as D
import Test exposing (..)


suite : Test
suite =
    describe "should decode values"
        [ test "should decode the value OK" <|
            \() ->
                D.decodeString Ast.decoder """{"def": {"type": "string"},"format": null,"maxLength": null,"minLength": null,"type": "string"}"""
                    |> Expect.equal (Ok SString)
        , test "should decode an optional string OK" <|
            \() ->
                D.decodeString Ast.decoder """{"def":{"innerType":{"def":{"type":"string"},"format":null,"maxLength":null,"minLength":null,"type":"string"},"type":"optional"},"type":"optional"}"""
                    |> Expect.equal (Ok (SOptional SString))
        , test "a bare nonoptional unwraps to its inner type" <|
            \() ->
                D.decodeString Ast.decoder """{"def":{"type":"nonoptional","innerType":{"def":{"type":"number","checks":[]},"type":"number","isInt":false}},"type":"nonoptional"}"""
                    |> Expect.equal (Ok SFloat)
        , test "nonoptional cancels a single optional" <|
            \() ->
                D.decodeString Ast.decoder """{"def":{"type":"nonoptional","innerType":{"def":{"type":"optional","innerType":{"def":{"type":"number","checks":[]},"type":"number","isInt":false}},"type":"optional"}},"type":"nonoptional"}"""
                    |> Expect.equal (Ok SFloat)
        , test "nonoptional cancels every nested optional (.required() over a doubly-optional field)" <|
            \() ->
                D.decodeString Ast.decoder """{"def":{"type":"nonoptional","innerType":{"def":{"type":"optional","innerType":{"def":{"type":"optional","innerType":{"def":{"type":"number","checks":[]},"type":"number","isInt":false}},"type":"optional"}},"type":"optional"}},"type":"nonoptional"}"""
                    |> Expect.equal (Ok SFloat)
        , test "should decode a simple object OK" <|
            \() ->
                D.decodeString Ast.decoder """{"def":{"shape":{"name":{"def":{"type":"string"},"format":null,"maxLength":null,"minLength":null,"type":"string"}},"type":"object"},"type":"object"}"""
                    |> Expect.equal (Ok (SObject (Dict.fromList [ ( "name", SString ) ])))
        , test "should decode an object with an object inside of it OK" <|
            \() ->
                D.decodeString Ast.decoder """{"def":{"shape":{"user":{"def":{"shape":{"age":{"def":{"innerType":{"def":{"abort":false,"check":"number_format","format":"safeint","type":"number"},"format":"safeint","isFinite":true,"isInt":true,"maxValue":9007199254740991,"minValue":-9007199254740991,"type":"number"},"type":"optional"},"type":"optional"},"name":{"def":{"type":"string"},"format":null,"maxLength":null,"minLength":null,"type":"string"}},"type":"object"},"type":"object"}},"type":"object"},"type":"object"}"""
                    |> Expect.equal
                        (Ok
                            (SObject
                                (Dict.fromList
                                    [ ( "user"
                                      , SObject
                                            (Dict.fromList
                                                [ ( "name", SString )
                                                , ( "age", SOptional SInt )
                                                ]
                                            )
                                      )
                                    ]
                                )
                            )
                        )
        , test "should decode this bizarre monstrosity" <|
            \() ->
                D.decodeString Ast.decoder """{"def":{"element":{"def":{"innerType":{"def":{"shape":{"dice":{"def":{"shape":{"sides":{"def":{"element":{"def":{"abort":false,"check":"number_format","format":"safeint","type":"number"},"format":"safeint","isFinite":true,"isInt":true,"maxValue":9007199254740991,"minValue":-9007199254740991,"type":"number"},"type":"array"},"element":{"def":{"abort":false,"check":"number_format","format":"safeint","type":"number"},"format":"safeint","isFinite":true,"isInt":true,"maxValue":9007199254740991,"minValue":-9007199254740991,"type":"number"},"type":"array"},"type":{"def":{"innerType":{"def":{"innerType":{"def":{"type":"string"},"format":null,"maxLength":null,"minLength":null,"type":"string"},"type":"nullable"},"type":"nullable"},"type":"optional"},"type":"optional"},"weight":{"def":{"innerType":{"def":{"checks":[],"type":"number"},"format":null,"isFinite":true,"isInt":false,"maxValue":null,"minValue":null,"type":"number"},"type":"nullable"},"type":"nullable"}},"type":"object"},"type":"object"},"names":{"def":{"element":{"def":{"type":"string"},"format":null,"maxLength":null,"minLength":null,"type":"string"},"type":"array"},"element":{"def":{"type":"string"},"format":null,"maxLength":null,"minLength":null,"type":"string"},"type":"array"}},"type":"object"},"type":"object"},"type":"optional"},"type":"optional"},"type":"array"},"element":{"def":{"innerType":{"def":{"shape":{"dice":{"def":{"shape":{"sides":{"def":{"element":{"def":{"abort":false,"check":"number_format","format":"safeint","type":"number"},"format":"safeint","isFinite":true,"isInt":true,"maxValue":9007199254740991,"minValue":-9007199254740991,"type":"number"},"type":"array"},"element":{"def":{"abort":false,"check":"number_format","format":"safeint","type":"number"},"format":"safeint","isFinite":true,"isInt":true,"maxValue":9007199254740991,"minValue":-9007199254740991,"type":"number"},"type":"array"},"type":{"def":{"innerType":{"def":{"innerType":{"def":{"type":"string"},"format":null,"maxLength":null,"minLength":null,"type":"string"},"type":"nullable"},"type":"nullable"},"type":"optional"},"type":"optional"},"weight":{"def":{"innerType":{"def":{"checks":[],"type":"number"},"format":null,"isFinite":true,"isInt":false,"maxValue":null,"minValue":null,"type":"number"},"type":"nullable"},"type":"nullable"}},"type":"object"},"type":"object"},"names":{"def":{"element":{"def":{"type":"string"},"format":null,"maxLength":null,"minLength":null,"type":"string"},"type":"array"},"element":{"def":{"type":"string"},"format":null,"maxLength":null,"minLength":null,"type":"string"},"type":"array"}},"type":"object"},"type":"object"},"type":"optional"},"type":"optional"},"type":"array"}"""
                    |> Expect.equal
                        (Ok
                            (SArray
                                (SOptional
                                    (SObject
                                        (Dict.fromList
                                            [ ( "dice"
                                              , SObject
                                                    (Dict.fromList
                                                        [ ( "sides", SArray SInt )
                                                        , ( "type", SOptional (SNullable SString) )
                                                        , ( "weight", SNullable SFloat )
                                                        ]
                                                    )
                                              )
                                            , ( "names", SArray SString )
                                            ]
                                        )
                                    )
                                )
                            )
                        )
        , test "should decode a union of string literals as an enum" <|
            \() ->
                -- z.enum(["a", "b"])
                D.decodeString Ast.decoder """{"def":{"type":"enum","entries":{"a":"a","b":"b"}},"type":"enum","enum":{"a":"a","b":"b"},"options":["a","b"]}"""
                    |> Expect.equal
                        (Ok
                            (SUnion
                                (Dict.fromList
                                    [ ( "A", [ SLiteralString "a" ] )
                                    , ( "B", [ SLiteralString "b" ] )
                                    ]
                                )
                            )
                        )
        , test "should decode a string literal" <|
            \() ->
                -- z.literal("hello")
                D.decodeString Ast.decoder """{"def":{"type":"literal","values":["hello"]},"type":"literal","values":{}}"""
                    |> Expect.equal (Ok (SUnion (Dict.fromList [ ( "Hello", [ SLiteralString "hello" ] ) ])))
        , test "should decode a list of string literals" <|
            \() ->
                -- z.literal(["hello", "world"])
                D.decodeString Ast.decoder """{"def":{"type":"literal","values":["hello","world"]},"type":"literal","values":{}}"""
                    |> Expect.equal (Ok (SUnion (Dict.fromList [ ( "Hello", [ SLiteralString "hello" ] ), ( "World", [ SLiteralString "world" ] ) ])))
        , test "should decode a list of mixed literals" <|
            \() ->
                -- z.literal(["hello", false, true, 232])
                D.decodeString Ast.decoder """{"def":{"type":"literal","values":["hello",false,true,232]},"type":"literal","values":{}}"""
                    |> Expect.equal (Ok (SUnion (Dict.fromList [ ( "Hello", [ SLiteralString "hello" ] ), ( "LiteralFalse", [ SLiteralBool False ] ), ( "LiteralTrue", [ SLiteralBool True ] ), ( "Int_232", [ SLiteralInt 232 ] ) ])))
        , test "should decode a tuple as STuple of its item types" <|
            \() ->
                -- z.tuple([z.string(), z.boolean()])
                D.decodeString Ast.decoder """{"def":{"type":"tuple","items":[{"def":{"type":"string"},"type":"string"},{"def":{"type":"boolean"},"type":"boolean"}]},"type":"tuple"}"""
                    |> Expect.equal (Ok (STuple [ SString, SBool ]))
        , test "should unwrap a .default() wrapper to its inner type" <|
            \() ->
                -- z.string().default("x")
                D.decodeString Ast.decoder """{"def":{"type":"default","innerType":{"def":{"type":"string"},"type":"string"}},"type":"default"}"""
                    |> Expect.equal (Ok SString)
        , test "should decode a set as SSet of its element type" <|
            \() ->
                -- z.set(z.string())
                D.decodeString Ast.decoder """{"def":{"type":"set","valueType":{"def":{"type":"string"},"type":"string"}},"type":"set"}"""
                    |> Expect.equal (Ok (SSet SString))
        , test "should decode an enum-keyed record as SEnumRecord, keys in declaration order" <|
            \() ->
                -- z.record(z.enum(["left", "right"]), z.object({ n: z.int() }).optional())
                D.decodeString Ast.decoder """{"def":{"type":"record","keyType":{"def":{"type":"enum","entries":{"left":"left","right":"right"}},"type":"enum","options":["left","right"]},"valueType":{"def":{"type":"optional","innerType":{"def":{"type":"object","shape":{"n":{"def":{"type":"number","check":"number_format","abort":false,"format":"safeint"},"type":"number","isInt":true}}},"type":"object"}},"type":"optional"}},"type":"record"}"""
                    |> Expect.equal
                        (Ok
                            (SEnumRecord [ "left", "right" ]
                                (SOptional (SObject (Dict.fromList [ ( "n", SInt ) ])))
                            )
                        )
        , test "should decode a PARTIAL enum-keyed record by wrapping a non-optional value in SOptional" <|
            \() ->
                -- z.partialRecord(z.enum(["left", "right"]), z.object({ n: z.int() })) — the TS
                -- serializer stamps def.partial; partiality implies value optionality
                D.decodeString Ast.decoder """{"def":{"type":"record","partial":true,"keyType":{"def":{"type":"enum","entries":{"left":"left","right":"right"}},"type":"enum","options":["left","right"]},"valueType":{"def":{"type":"object","shape":{"n":{"def":{"type":"number","check":"number_format","abort":false,"format":"safeint"},"type":"number","isInt":true}}},"type":"object"}},"type":"record"}"""
                    |> Expect.equal
                        (Ok
                            (SEnumRecord [ "left", "right" ]
                                (SOptional (SObject (Dict.fromList [ ( "n", SInt ) ])))
                            )
                        )
        , test "should decode a PARTIAL enum-keyed record with an already-optional value WITHOUT double-wrapping" <|
            \() ->
                -- z.partialRecord(z.enum(["left", "right"]), z.object({ n: z.int() }).optional())
                D.decodeString Ast.decoder """{"def":{"type":"record","partial":true,"keyType":{"def":{"type":"enum","entries":{"left":"left","right":"right"}},"type":"enum","options":["left","right"]},"valueType":{"def":{"type":"optional","innerType":{"def":{"type":"object","shape":{"n":{"def":{"type":"number","check":"number_format","abort":false,"format":"safeint"},"type":"number","isInt":true}}},"type":"object"}},"type":"optional"}},"type":"record"}"""
                    |> Expect.equal
                        (Ok
                            (SEnumRecord [ "left", "right" ]
                                (SOptional (SObject (Dict.fromList [ ( "n", SInt ) ])))
                            )
                        )
        , test "should decode a numeric nativeEnum (with TS reverse mappings) as an int-valued union" <|
            \() ->
                -- z.nativeEnum(enum { Red, Green }) — entries carry both forward and reverse mappings
                D.decodeString Ast.decoder """{"def":{"type":"enum","entries":{"0":"Red","1":"Green","Red":0,"Green":1}},"type":"enum"}"""
                    |> Expect.equal (Ok (SUnion (Dict.fromList [ ( "Green", [ SLiteralInt 1 ] ), ( "Red", [ SLiteralInt 0 ] ) ])))
        , test "should decode a discriminated union, keying variants by discriminant and stripping the tag from the payload" <|
            \() ->
                -- z.discriminatedUnion("tag", [ z.object({ tag: z.literal("user"), x: z.string() }) ])
                D.decodeString Ast.decoder """{"def":{"type":"union","discriminator":"tag","options":[{"def":{"type":"object","shape":{"tag":{"def":{"type":"literal","values":["user"]},"type":"literal","values":{}},"x":{"def":{"type":"string"},"type":"string"}}},"type":"object"}]},"type":"union"}"""
                    |> Expect.equal
                        (Ok
                            (SDiscriminatedUnion
                                { discriminator = "tag"
                                , variants = Dict.fromList [ ( "user", SObject (Dict.fromList [ ( "x", SString ) ]) ) ]
                                }
                            )
                        )
        , test "should INFER a discriminator for a plain union of objects sharing a required literal prop" <|
            \() ->
                -- z.union([ z.object({ __typename: z.literal("CallToActionAnchor"), anchor: z.string() }),
                --           z.object({ __typename: z.literal("CallToActionLink"), url: z.string() }) ])
                -- no "discriminator" in the def — __typename qualifies in every option, so it's inferred
                D.decodeString Ast.decoder """{"def":{"type":"union","options":[{"def":{"type":"object","shape":{"__typename":{"def":{"type":"literal","values":["CallToActionAnchor"]},"type":"literal"},"anchor":{"def":{"type":"string"},"type":"string"}}},"type":"object"},{"def":{"type":"object","shape":{"__typename":{"def":{"type":"literal","values":["CallToActionLink"]},"type":"literal"},"url":{"def":{"type":"string"},"type":"string"}}},"type":"object"}]},"type":"union"}"""
                    |> Expect.equal
                        (Ok
                            (SDiscriminatedUnion
                                { discriminator = "__typename"
                                , variants =
                                    Dict.fromList
                                        [ ( "CallToActionAnchor", SObject (Dict.fromList [ ( "anchor", SString ) ]) )
                                        , ( "CallToActionLink", SObject (Dict.fromList [ ( "url", SString ) ]) )
                                        ]
                                }
                            )
                        )
        , test "should NOT infer when options share no discriminating literal — stays a plain (positionally-keyed) union" <|
            \() ->
                -- z.union([ z.object({ a: z.string() }), z.object({ b: z.string() }) ])
                D.decodeString Ast.decoder """{"def":{"type":"union","options":[{"def":{"type":"object","shape":{"a":{"def":{"type":"string"},"type":"string"}}},"type":"object"},{"def":{"type":"object","shape":{"b":{"def":{"type":"string"},"type":"string"}}},"type":"object"}]},"type":"union"}"""
                    |> Expect.equal
                        (Ok
                            (SUnion
                                (Dict.fromList
                                    [ ( "Variant0", [ SObject (Dict.fromList [ ( "a", SString ) ]) ] )
                                    , ( "Variant1", [ SObject (Dict.fromList [ ( "b", SString ) ]) ] )
                                    ]
                                )
                            )
                        )
        , test "should decode a union of literal-led tuples as a tagged union, keying each variant's payload by its tag" <|
            \() ->
                -- z.union([ z.tuple([ z.literal("Moved"), z.string(), z.boolean() ]), z.tuple([ z.literal("SignedOut") ]) ])
                D.decodeString Ast.decoder """{"def":{"type":"union","options":[{"def":{"type":"tuple","items":[{"def":{"type":"literal","values":["Moved"]},"type":"literal"},{"def":{"type":"string"},"type":"string"},{"def":{"type":"boolean"},"type":"boolean"}],"rest":null},"type":"tuple"},{"def":{"type":"tuple","items":[{"def":{"type":"literal","values":["SignedOut"]},"type":"literal"}],"rest":null},"type":"tuple"}]},"type":"union"}"""
                    |> Expect.equal
                        (Ok
                            (STaggedUnion
                                (Dict.fromList
                                    [ ( "Moved", [ SString, SBool ] )
                                    , ( "SignedOut", [] )
                                    ]
                                )
                            )
                        )
        , test "should NOT tag a union of tuples that share a leading literal — stays a plain union" <|
            \() ->
                -- z.union([ z.tuple([ z.literal("a"), z.string() ]), z.tuple([ z.literal("a"), z.boolean() ]) ])
                D.decodeString Ast.decoder """{"def":{"type":"union","options":[{"def":{"type":"tuple","items":[{"def":{"type":"literal","values":["a"]},"type":"literal"},{"def":{"type":"string"},"type":"string"}],"rest":null},"type":"tuple"},{"def":{"type":"tuple","items":[{"def":{"type":"literal","values":["a"]},"type":"literal"},{"def":{"type":"boolean"},"type":"boolean"}],"rest":null},"type":"tuple"}]},"type":"union"}"""
                    |> Expect.equal
                        (Ok
                            (SUnion
                                (Dict.fromList
                                    [ ( "Variant0", [ STuple [ SUnion (Dict.fromList [ ( "A", [ SLiteralString "a" ] ) ]), SString ] ] )
                                    , ( "Variant1", [ STuple [ SUnion (Dict.fromList [ ( "A", [ SLiteralString "a" ] ) ]), SBool ] ] )
                                    ]
                                )
                            )
                        )
        ]
