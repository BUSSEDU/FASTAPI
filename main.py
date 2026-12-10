
from fastapi import Depends, FastAPI, Path, Query, Request, HTTPException
from fastapi.responses import HTMLResponse, JSONResponse, FileResponse
from pydantic import BaseModel, Field
from typing import Optional
from user_jwt import createToken, validateToken
from fastapi.security import HTTPBearer
from db.database import Session, engine, Base
from models.movie import Movie as ModelMovie
from fastapi.encoders import jsonable_encoder
from fastapi.middleware.cors import CORSMiddleware
import jwt

app = FastAPI(
    title="Aprendiendo FastAPI",
    description="Una api en los primeros pasos",
    version="0.0.1"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)


class User(BaseModel):
    email: str
    password: str


class BearerJWR(HTTPBearer):
    async def __call__(self, request: Request):
        auth = await super().__call__(request)

        try:
            data = validateToken(auth.credentials)
        except jwt.InvalidTokenError:
            raise HTTPException(
                status_code=401,
                detail='Token invalido'
            )

        if not data or data.get('email') != 'lalo@example.com':
            raise HTTPException(
                status_code=403,
                detail='Credenciales invalidas'
            )

        return data


class Movie(BaseModel):
    id: Optional[int] = None
    title: str = Field(
        default='Titulo de la pelicula',
        min_length=5,
        max_length=30
    )
    overview: str = Field(
        default='Descripcion de la pelicula',
        min_length=15,
        max_length=60
    )
    year: int = Field(default=2023)
    rating: float = Field(ge=1, le=10)
    category: str = Field(
        default='Categoria de la pelicula',
        min_length=3,
        max_length=30
    )


""" Metodo de creacion """
@app.post('/movies', tags=['Movies'], status_code=201)
def create_movie(movie: Movie):
    db = Session()

    try:
        newMovie = ModelMovie(**movie.model_dump())
        db.add(newMovie)
        db.commit()

        return JSONResponse(
            status_code=201,
            content={'message': 'Se ha registrado la pelicula'}
        )
    finally:
        db.close()


""" Metodo de autenticacion """
@app.post('/login', tags=['authentication'])
def login(user: User):
    if user.email == 'lalo@example.com' and user.password == '1234':
        token: str = createToken({"email": user.email})

        return JSONResponse(
            content=token,
            status_code=200
        )

    return JSONResponse(
        status_code=401,
        content={'message': 'Credenciales incorrectas'}
    )


""" Metodo de obtencion """
@app.get(
    '/movies',
    tags=['Movies'],
    dependencies=[Depends(BearerJWR())]
)
def get_movies():
    db = Session()

    try:
        data = db.query(ModelMovie).all()
        return JSONResponse(content=jsonable_encoder(data))
    finally:
        db.close()


@app.get('/movies/{id}', tags=['Movies'], status_code=200)
def get_movie(id: int = Path(ge=1, le=100)):
    db = Session()

    try:
        data = db.query(ModelMovie).filter(
            ModelMovie.id == id
        ).first()

        if not data:
            return JSONResponse(
                status_code=404,
                content={'message': 'No se ha encontrado la pelicula'}
            )

        return JSONResponse(
            status_code=200,
            content=jsonable_encoder(data)
        )
    finally:
        db.close()


@app.get('/movies/', tags=['Movies'])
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


""" Metodo de actualizacion """
@app.put('/movies/{id}', tags=['Movies'], status_code=200)
def update_movie(id: int, movie: Movie):
    db = Session()

    try:
        data = db.query(ModelMovie).filter(
            ModelMovie.id == id
        ).first()

        if not data:
            return JSONResponse(
                status_code=404,
                content={'message': 'No se ha encontrado la pelicula'}
            )

        data.title = movie.title
        data.overview = movie.overview
        data.year = movie.year
        data.rating = movie.rating
        data.category = movie.category

        db.commit()

        return JSONResponse(
            content={'message': 'Se ha modificado la pelicula'}
        )
    finally:
        db.close()


""" Metodo de eliminacion """
@app.delete('/movies/{id}', tags=['Movies'], status_code=200)
def delete_movie(id: int):
    db = Session()

    try:
        data = db.query(ModelMovie).filter(
            ModelMovie.id == id
        ).first()

        if not data:
            return JSONResponse(
                status_code=404,
                content={'message': 'No se ha encontrado la pelicula'}
            )

        db.delete(data)
        db.commit()

        return JSONResponse(
            content={'message': 'Se ha eliminado la pelicula'}
        )
    finally:
        db.close()


@app.get("/", tags=['inicio'])
def read_root():
    return FileResponse("fronted/index.html")


if __name__ == "__main__":
    import os
    import uvicorn

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=int(os.getenv("PORT", "8000"))
    )
