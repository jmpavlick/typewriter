module GenerateZodBindings exposing (main)

{-| -}

import Ast exposing (Value(..))
import Builder
import Dict exposing (Dict)
import Gen.CodeGen.Generate as Generate
import Json.Decode as D
import Json.Encode
import Maybe.Extra


type alias Args =
    { outputModuleNamespace : List String
    , decls : List Builder.VersionedDecl
    , imports : List Builder.Import
    }


argsDecoder : D.Decoder Args
argsDecoder =
    D.map3 Args
        (D.field "outputModuleNamespace" <| D.list D.string)
        (D.field "decls" <|
            D.map (Dict.toList >> List.map (\( name, ( schemaVersion, value ) ) -> { schemaVersion = schemaVersion, decl = ( name, value ) })) <|
                D.dict <|
                    D.map2 Tuple.pair
                        (D.field "schemaVersion" D.string)
                        (D.field "schema" Ast.decoder)
        )
        (D.field "imports" <|
            D.list <|
                D.map2 Builder.Import
                    (D.field "moduleName" <| D.list D.string)
                    (D.field "value" Ast.decoder)
        )


{-| the generator's report, always written beside the modules: the decls that couldn't be fully
generated, each with why. returned like any other file; typewriter reads it from the output and never writes it
-}
reportPath : String
reportPath =
    "errors.json"


main : Program Json.Encode.Value () ()
main =
    Generate.fromJson argsDecoder
        (\{ outputModuleNamespace, decls, imports } ->
            let
                outputs =
                    List.map (Builder.build imports outputModuleNamespace) decls

                errors =
                    List.filter (\( _, messages ) -> not (List.isEmpty messages)) (List.map Tuple.first outputs)

                report =
                    { path = reportPath
                    , contents =
                        Json.Encode.encode 2 <|
                            Json.Encode.list
                                (\( name, messages ) ->
                                    Json.Encode.object
                                        [ ( "name", Json.Encode.string name )
                                        , ( "messages", Json.Encode.list Json.Encode.string messages )
                                        ]
                                )
                                errors
                    , warnings = []
                    }
            in
            Maybe.Extra.values (List.map Tuple.second outputs) ++ [ report ]
        )
