
from pathlib import Path as FilePath
from typing import Optional

import jwt
from fastapi import Depends, FastAPI, Path, Query, Request, HTTPException
from fastapi.encoders import jsonable_encoder
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.security import HTTPBearer
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from user_jwt import createToken, validateToken
from db.database import Session, engine, Base
from models.movie import Movie as ModelMovie


# RUTAS DE LOS ARCHIVOS
BASE_DIR = FilePath(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR / "frontend"


# APLICACIÓN
app = FastAPI(
    title="Aprendiendo FastAPI",
    version="0.0.1"
)


# CONFIGURACIÓN CORS PARA PRUEBAS LOCALES
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# PUBLICAR ARCHIVOS DEL FRONTEND
app.mount(
    "/frontend",
    StaticFiles(directory=str(FRONTEND_DIR)),
    name="frontend"
)


# CREAR TABLAS
Base.metadata.create_all(bind=engine)


# MODELO DE USUARIO
class User(BaseModel):
    email: str
    password: str


# VALIDACIÓN JWT
class BearerJWR(HTTPBearer):
    async def __call__(self, request: Request):
        auth = await super().__call__(request)

        try:
            data = validateToken(auth.credentials)
        except jwt.InvalidTokenError:
            raise HTTPException(
                status_code=401,
                detail="Token invalido"
            )

        if not data or data.get("email") != "lalo@example.com":
            raise HTTPException(
                status_code=403,
                detail="Credenciales invalidas"
            )

        return data


# MODELO DE PELÍCULA
class Movie(BaseModel):
    id: Optional[int] = None
    title: str = Field(
        default="Titulo de la pelicula",
        min_length=5,
        max_length=30
    )
    overview: str = Field(
        default="Descripcion de la pelicula",
        min_length=15,
        max_length=60
    )
    year: int = Field(default=2023)
    rating: float = Field(ge=1, le=10)
    category: str = Field(
        default="Categoria de la pelicula",
        min_length=3,
        max_length=30
    )


# INICIO: MOSTRAR FRONTEND
@app.get("/", tags=["inicio"])
def read_root():
    return FileResponse(str(FRONTEND_DIR / "index.html"))


# LOGIN
@app.post("/login", tags=["authentication"])
def login(user: User):
    if user.email == "lalo@example.com" and user.password == "1234":
        token: str = createToken({"email": user.email})
        return JSONResponse(content=token, status_code=200)

    return JSONResponse(
        status_code=401,
        content={"message": "Credenciales incorrectas"}
    )


# CREAR PELÍCULA
@app.post("/movies", tags=["Movies"], status_code=201)
def create_movie(movie: Movie):
    db = Session()

    try:
        newMovie = ModelMovie(**movie.model_dump())
        db.add(newMovie)
        db.commit()

        return JSONResponse(
            status_code=201,
            content={"message": "Se ha registrado la pelicula"}
        )
    finally:
        db.close()


# OBTENER TODAS LAS PELÍCULAS
@app.get(
    "/movies",
    tags=["Movies"],
    dependencies=[Depends(BearerJWR())]
)
def get_movies():
    db = Session()

    try:
        data = db.query(ModelMovie).all()
        return JSONResponse(content=jsonable_encoder(data))
    finally:
        db.close()


# OBTENER PELÍCULA POR ID
@app.get("/movies/{id}", tags=["Movies"], status_code=200)
def get_movie(id: int = Path(ge=1, le=100)):
    db = Session()

    try:
        data = db.query(ModelMovie).filter(ModelMovie.id == id).first()

        if not data:
            return JSONResponse(
                status_code=404,
                content={"message": "No se ha encontrado la pelicula"}
            )

        return JSONResponse(
            status_code=200,
            content=jsonable_encoder(data)
        )
    finally:
        db.close()


# OBTENER PELÍCULAS POR CATEGORÍA
@app.get("/movies/", tags=["Movies"])
def get_movies_by_category(
    category: str = Query(min_length=3, max_length=30)
):
    db = Session()

    try:
        data = db.query(ModelMovie).filter(
            ModelMovie.category == category
        ).all()

        return JSONResponse(content=jsonable_encoder(data))
    finally:
        db.close()


# ACTUALIZAR PELÍCULA
@app.put("/movies/{id}", tags=["Movies"], status_code=200)
def update_movie(id: int, movie: Movie):
    db = Session()

    try:
        data = db.query(ModelMovie).filter(
            ModelMovie.id == id
        ).first()

        if not data:
            return JSONResponse(
                status_code=404,
                content={"message": "No se ha encontrado la pelicula"}
            )

        data.title = movie.title
        data.overview = movie.overview
        data.year = movie.year
        data.rating = movie.rating
        data.category = movie.category

        db.commit()

        return JSONResponse(
            content={"message": "Se ha modificado la pelicula"}
        )
    finally:
        db.close()


# ELIMINAR PELÍCULA
@app.delete("/movies/{id}", tags=["Movies"], status_code=200)
def delete_movie(id: int):
    db = Session()

    try:
        data = db.query(ModelMovie).filter(
            ModelMovie.id == id
        ).first()

        if not data:
            return JSONResponse(
                status_code=404,
                content={"message": "No se ha encontrado la pelicula"}
            )

        db.delete(data)
        db.commit()

        return JSONResponse(
            content={"message": "Se ha eliminado la pelicula"}
        )
    finally:
        db.close()
