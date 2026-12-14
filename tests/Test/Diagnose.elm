module Test.Diagnose exposing (suite)

import Ast exposing (Value(..))
import Builder
import Dict
import Expect
import Test exposing (..)


{-| what a failed decl reports, given its root value
-}
diagnose : Ast.Value -> List String
diagnose =
    Builder.diagnose Dict.empty


suite : Test
suite =
    describe "Builder.diagnose names the failing construct and where it starts"
        [ test "an unsupported root" <|
            \() ->
                diagnose (SUnimplemented "intersection")
                    |> Expect.equal [ "at the root: z.intersection isn't supported" ]
        , test "a nested failure is reported once, at the node, not at its ancestors" <|
            \() ->
                diagnose (SObject (Dict.fromList [ ( "ok", SString ), ( "rows", SOptional (SArray (SObject (Dict.fromList [ ( "inner", SUnimplemented "lazy" ) ]))) ) ]))
                    |> Expect.equal [ "at .rows[].inner: z.lazy isn't supported" ]
        , test "every independent failure is reported" <|
            \() ->
                diagnose (STuple [ SSet (SObject Dict.empty), SString, SRecord (SUnimplemented "pipe") ])
                    |> Expect.equal
                        [ "at .0: z.set of a non-comparable element (Elm's Set needs String, Int or Float)"
                        , "at .2{}: z.pipe isn't supported"
                        ]
        , test "a root discriminated union is walked through its options" <|
            \() ->
                diagnose
                    (SDiscriminatedUnion
                        { discriminator = "kind"
                        , variants = Dict.fromList [ ( "a", SObject Dict.empty ), ( "b", SObject (Dict.fromList [ ( "y", SUnimplemented "intersection" ) ]) ) ]
                        }
                    )
                    |> Expect.equal [ "at |b.y: z.intersection isn't supported" ]
        , test "a union of objects with no discriminator is the culprit itself" <|
            \() ->
                diagnose (SObject (Dict.fromList [ ( "shape", SUnion (Dict.fromList [ ( "0", [ SObject Dict.empty ] ), ( "1", [ SObject Dict.empty ] ) ]) ) ]))
                    |> Expect.equal [ "at .shape: z.union whose options aren't all literals, and share no literal discriminator" ]
        , test "a decl that maps produces nothing" <|
            \() ->
                diagnose (SObject (Dict.fromList [ ( "a", SString ) ]))
                    |> Expect.equal []
        ]
