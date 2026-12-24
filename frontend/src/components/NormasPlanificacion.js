import React from 'react';
import { Box, Button, Grid, IconButton, MenuItem, Paper, TextField, Tooltip, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { VISITAS, crearLinea, esGlobalGap, opcionesDeNorma } from '../utils/normas';

const Desplegable = ({ label, value, opciones, onChange }) => (
  <TextField select fullWidth size="small" label={label} value={value} onChange={(e) => onChange(e.target.value)}>
    <MenuItem value=""><em>Ninguno</em></MenuItem>
    {opciones.map((opt) => <MenuItem key={opt} value={opt}>{opt}</MenuItem>)}
  </TextField>
);

// Un recuadro por norma elegida. Cada línea es: alcance, tipo de visita,
// número de visitas y tipo de visita adicional, como en el Word.
const NormasPlanificacion = ({ normas, opciones, onChange }) => {
  const cambiarLineas = (norma, transformar) => onChange(
    normas.map((n) => (n.norma === norma ? { ...n, lineas: transformar(n.lineas) } : n))
  );

  return normas.map(({ norma, lineas }) => {
    const { alcances, tipos } = opcionesDeNorma(opciones, norma);
    const conVisitas = !esGlobalGap(norma); // GLOBALG.A.P. no lleva número de visitas en el Word

    return (
      <Paper key={norma} variant="outlined" sx={{ p: 2, mb: 2 }} data-testid={`norma-${norma}`}>
        <Typography variant="subtitle2" color="primary" sx={{ mb: 1.5, fontWeight: 700 }}>{norma}</Typography>

        {lineas.map((linea, i) => {
          const cambiar = (campo) => (valor) => cambiarLineas(norma, (actuales) =>
            actuales.map((l, j) => (j === i ? { ...l, [campo]: valor } : l)));

          return (
            <Box key={i} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mb: 2 }}>
              <Grid container spacing={1.5} sx={{ flexGrow: 1 }}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Desplegable label="Alcance" value={linea.alcance} opciones={alcances} onChange={cambiar('alcance')} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Desplegable label="Tipo de visita" value={linea.tipo} opciones={tipos} onChange={cambiar('tipo')} />
                </Grid>
                {conVisitas && (
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Desplegable label="Número de visitas" value={linea.visitas} opciones={VISITAS} onChange={cambiar('visitas')} />
                  </Grid>
                )}
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Desplegable label="Tipo de visita adicional" value={linea.tipo_adicional} opciones={tipos} onChange={cambiar('tipo_adicional')} />
                </Grid>
              </Grid>
              {lineas.length > 1 && (
                <Tooltip title="Quitar este alcance">
                  <IconButton
                    size="small"
                    aria-label={`Quitar alcance ${i + 1} de ${norma}`}
                    onClick={() => cambiarLineas(norma, (actuales) => actuales.filter((_, j) => j !== i))}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Box>
          );
        })}

        <Button
          size="small"
          startIcon={<AddIcon />}
          onClick={() => cambiarLineas(norma, (actuales) => [...actuales, crearLinea()])}
        >
          Agregar otro alcance a {norma}
        </Button>
      </Paper>
    );
  });
};

export default NormasPlanificacion;
