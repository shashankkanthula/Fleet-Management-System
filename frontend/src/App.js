import React, { useState, useEffect } from 'react';
import {
  Container, Typography, Box, TextField, Button, Snackbar, Alert, Divider, Grid, AppBar, Toolbar, Chip, CircularProgress, Card, CardContent, CardHeader, Avatar, Paper, Stack, IconButton, useTheme, useMediaQuery
} from '@mui/material';
import { 
  DirectionsCar, Person, Add, Dashboard, Phone, Badge, GpsFixed, SimCard, Business, Speed, Security, Analytics, Menu, Close, CheckCircle, Star, TrendingUp
} from '@mui/icons-material';

const initialState = {
  vehicle: {
    tagName: '',
    regNo: '',
    imei: '',
    trackType: '',
  },
  driver: {
    name: '',
    mobile: '',
    licenceno: '',
  },
};

const validateField = (group, name, value) => {
  if (value === undefined || value === null) {
    value = '';
  }
  
  switch (`${group}.${name}`) {
    case 'vehicle.tagName':
      if (!value.trim()) return 'Tag name is required';
      return /^[a-zA-Z0-9]+$/.test(value) ? '' : 'Alphanumeric only';
    case 'vehicle.regNo':
      if (!value.trim()) return 'Registration number is required';
      return /^[a-zA-Z0-9]+$/.test(value) && value.length <= 15 ? '' : 'Alphanumeric, max 15 chars';
    case 'vehicle.imei':
      if (!value.trim()) return 'IMEI is required';
      return /^\d{1,16}$/.test(value) ? '' : 'Numeric, max 16 digits';
    case 'vehicle.trackType':
      if (!value.trim()) return 'Please select GPS or SIM tracking type';
      return ['GPS', 'SIM'].includes(value) ? '' : 'Please select GPS or SIM tracking type';
    case 'driver.name':
      if (!value.trim()) return 'Driver name is required';
      return /^[a-zA-Z ]+$/.test(value) ? '' : 'Alphabetic only';
    case 'driver.mobile':
      if (!value.trim()) return 'Mobile number is required';
      return /^\d{1,10}$/.test(value) ? '' : 'Numeric, max 10 digits';
    case 'driver.licenceno':
      if (!value.trim()) return 'License number is required';
      return /^[a-zA-Z0-9]+$/.test(value) && value.length <= 20 ? '' : 'Alphanumeric, max 20 chars';
    default:
      return '';
  }
};

function App() {
  const [form, setForm] = useState(initialState);
  const [errors, setErrors] = useState({});
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [loading, setLoading] = useState(false);
  const [vehicleCount, setVehicleCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const API_BASE = 'http://localhost:4000/api';

  const getVehicleCount = async () => {
    try {
      const res = await fetch(`${API_BASE}/vehicles`);
      const data = await res.json();
      if (data.success) {
        setVehicleCount(data.total);
      }
    } catch (error) {
      console.error('Error fetching vehicle count:', error);
    }
  };

  useEffect(() => {
    getVehicleCount();
  }, []);

  const handleVehicleChange = (field, value) => {
    const safeValue = value || '';
    
    setForm(prev => ({
      ...prev,
      vehicle: {
        ...prev.vehicle,
        [field]: safeValue,
      },
    }));
    setErrors(prev => ({
      ...prev,
      [`vehicle.${field}`]: validateField('vehicle', field, safeValue),
    }));
  };

  const handleDriverChange = (field, value) => {
    const safeValue = value || '';
    
    setForm(prev => ({
      ...prev,
      driver: {
        ...prev.driver,
        [field]: safeValue,
      },
    }));
    setErrors(prev => ({
      ...prev,
      [`driver.${field}`]: validateField('driver', field, safeValue),
    }));
  };

  const handleTrackTypeSelect = (trackType) => {
    handleVehicleChange('trackType', trackType);
  };

  const validateAll = () => {
    const newErrors = {};
    Object.entries(form).forEach(([group, fields]) => {
      Object.entries(fields).forEach(([name, value]) => {
        const safeValue = value || '';
        const err = validateField(group, name, safeValue);
        if (err) newErrors[`${group}.${name}`] = err;
      });
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const formData = {
      vehicle: {
        tagName: form.vehicle.tagName || '',
        regNo: form.vehicle.regNo || '',
        imei: form.vehicle.imei || '',
        trackType: form.vehicle.trackType || '',
      },
      driver: {
        name: form.driver.name || '',
        mobile: form.driver.mobile || '',
        licenceno: form.driver.licenceno || '',
      },
    };
    
    if (!validateAll()) {
      setSnackbar({ open: true, message: 'Please fix validation errors.', severity: 'error' });
      return;
    }
    
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/vehicles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Error adding vehicle');
      setSnackbar({ open: true, message: data.message || 'Vehicle registered successfully and saved to Excel!', severity: 'success' });
      setForm(initialState);
      setErrors({});
      await getVehicleCount();
    } catch (err) {
      setSnackbar({ open: true, message: err.message, severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const features = [
    {
      icon: <GpsFixed sx={{ fontSize: 40, color: '#1976d2' }} />,
      title: 'GPS Tracking',
      description: 'Real-time GPS tracking for precise vehicle location monitoring'
    },
    {
      icon: <SimCard sx={{ fontSize: 40, color: '#1976d2' }} />,
      title: 'SIM Tracking',
      description: 'Cellular-based tracking for comprehensive fleet management'
    },
    {
      icon: <Analytics sx={{ fontSize: 40, color: '#1976d2' }} />,
      title: 'Analytics Dashboard',
      description: 'Comprehensive analytics and reporting for fleet optimization'
    },
    {
      icon: <Security sx={{ fontSize: 40, color: '#1976d2' }} />,
      title: 'Secure Storage',
      description: 'Excel-based secure data storage with automatic backups'
    }
  ];

  return (
    <Box sx={{ flexGrow: 1, minHeight: '100vh', backgroundColor: '#fafafa' }}>
      {/* Navigation */}
      <AppBar position="fixed" elevation={0} sx={{ backgroundColor: 'rgba(255, 255, 255, 0.95)', backdropFilter: 'blur(10px)' }}>
        <Toolbar sx={{ justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <DirectionsCar sx={{ mr: 2, color: '#1976d2', fontSize: 32 }} />
            <Typography variant="h6" sx={{ color: '#1976d2', fontWeight: 700, display: { xs: 'none', sm: 'block' } }}>
              FleetTrack Pro
            </Typography>
          </Box>
          
          {isMobile ? (
            <IconButton onClick={() => setMobileMenuOpen(!mobileMenuOpen)} sx={{ color: '#1976d2' }}>
              {mobileMenuOpen ? <Close /> : <Menu />}
            </IconButton>
          ) : (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <Chip 
                label={`${vehicleCount} Vehicles`} 
                color="primary" 
                size="small"
                icon={<Dashboard />}
                sx={{ fontWeight: 600 }}
              />
            </Box>
          )}
        </Toolbar>
      </AppBar>

      {/* Hero Section */}
      <Box sx={{ 
        pt: 10, 
        pb: 8, 
        background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
        color: 'white',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <Container maxWidth="lg">
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={6}>
              <Typography variant="h2" sx={{ fontWeight: 700, mb: 2, fontSize: { xs: '2.5rem', md: '3.5rem' } }}>
                Smart Fleet Management
              </Typography>
              <Typography variant="h5" sx={{ mb: 3, opacity: 0.9, fontWeight: 300 }}>
                Track, manage, and optimize your vehicle fleet with advanced GPS and SIM tracking technology
              </Typography>
              <Stack direction="row" spacing={2} sx={{ mb: 4 }}>
                <Chip icon={<CheckCircle />} label="Real-time Tracking" color="success" />
                <Chip icon={<Security />} label="Secure Data" color="info" />
                <Chip icon={<TrendingUp />} label="Analytics" color="warning" />
              </Stack>
            </Grid>
            <Grid item xs={12} md={6}>
              <Box sx={{ textAlign: 'center' }}>
                <DirectionsCar sx={{ fontSize: 200, opacity: 0.1, position: 'absolute', right: -50, top: 50 }} />
                <Paper elevation={8} sx={{ p: 4, backgroundColor: 'rgba(255, 255, 255, 0.95)', backdropFilter: 'blur(10px)' }}>
                  <Typography variant="h4" sx={{ color: '#1976d2', fontWeight: 600, mb: 2 }}>
                    Fleet Statistics
                  </Typography>
                  <Typography variant="h2" sx={{ color: '#1976d2', fontWeight: 700, mb: 1 }}>
                    {vehicleCount}
                  </Typography>
                  <Typography variant="h6" sx={{ color: 'text.secondary', mb: 3 }}>
                    Vehicles Registered
                  </Typography>
                  <Button 
                    variant="contained" 
                    size="large" 
                    startIcon={<Add />}
                    onClick={() => document.getElementById('registration-form').scrollIntoView({ behavior: 'smooth' })}
                    sx={{ px: 4, py: 1.5, fontSize: '1.1rem' }}
                  >
                    Register New Vehicle
                  </Button>
                </Paper>
              </Box>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Features Section */}
      <Box sx={{ py: 8, backgroundColor: 'white' }}>
        <Container maxWidth="lg">
          <Typography variant="h3" align="center" sx={{ mb: 6, fontWeight: 600, color: '#1976d2' }}>
            Why Choose FleetTrack Pro?
          </Typography>
          <Grid container spacing={4} justifyContent="center">
            {features.map((feature, index) => (
              <Grid item xs={12} sm={6} md={6} lg={6} key={index}>
                <Card sx={{ 
                  height: '100%', 
                  textAlign: 'center', 
                  p: 3,
                  transition: 'transform 0.3s ease-in-out, box-shadow 0.3s ease-in-out',
                  '&:hover': {
                    transform: 'translateY(-8px)',
                    boxShadow: 8
                  }
                }}>
                  <Box sx={{ mb: 2 }}>
                    {feature.icon}
                  </Box>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, color: '#1976d2' }}>
                    {feature.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {feature.description}
                  </Typography>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Registration Form */}
      <Box id="registration-form" sx={{ py: 8, backgroundColor: '#f5f5f5' }}>
        <Container maxWidth="lg">
          <Typography variant="h3" align="center" sx={{ mb: 6, fontWeight: 600, color: '#1976d2' }}>
            Register New Vehicle
          </Typography>
          
          <Card sx={{ maxWidth: 800, mx: 'auto', boxShadow: 8, borderRadius: 3 }}>
            <CardHeader
              avatar={<Avatar sx={{ bgcolor: '#1976d2', width: 56, height: 56 }}><Add /></Avatar>}
              title="Vehicle & Driver Registration"
              subheader="Complete the form below to register a new vehicle in your fleet"
              sx={{ 
                backgroundColor: '#f8f9fa',
                borderBottom: '1px solid #e0e0e0'
              }}
            />
            <CardContent sx={{ p: 4 }}>
              <form onSubmit={handleSubmit}>
                <Grid container spacing={4}>
                  <Grid item xs={12} md={6}>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                      <DirectionsCar sx={{ mr: 2, color: '#1976d2', fontSize: 28 }} />
                      <Typography variant="h5" color="primary" sx={{ fontWeight: 600 }}>
                        Vehicle Details
                      </Typography>
                    </Box>
                    
                    <TextField
                      label="Tag Name"
                      value={form.vehicle.tagName || ''}
                      onChange={(e) => handleVehicleChange('tagName', e.target.value)}
                      error={!!errors['vehicle.tagName']}
                      helperText={errors['vehicle.tagName']}
                      fullWidth
                      margin="normal"
                      variant="outlined"
                      size="large"
                      required
                      sx={{ mb: 2 }}
                    />
                    
                    <TextField
                      label="Registration Number"
                      value={form.vehicle.regNo || ''}
                      onChange={(e) => handleVehicleChange('regNo', e.target.value)}
                      error={!!errors['vehicle.regNo']}
                      helperText={errors['vehicle.regNo']}
                      fullWidth
                      margin="normal"
                      variant="outlined"
                      size="large"
                      required
                      sx={{ mb: 2 }}
                    />
                    
                    <TextField
                      label="IMEI Number"
                      value={form.vehicle.imei || ''}
                      onChange={(e) => handleVehicleChange('imei', e.target.value)}
                      error={!!errors['vehicle.imei']}
                      helperText={errors['vehicle.imei']}
                      fullWidth
                      margin="normal"
                      variant="outlined"
                      size="large"
                      required
                      sx={{ mb: 3 }}
                    />
                    
                    <Box>
                      <Typography variant="body1" color="text.secondary" gutterBottom sx={{ mb: 2 }}>
                        Tracking Type *
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 2 }}>
                        <Button
                          variant={form.vehicle.trackType === 'GPS' ? 'contained' : 'outlined'}
                          color={form.vehicle.trackType === 'GPS' ? 'success' : 'primary'}
                          startIcon={<GpsFixed />}
                          onClick={() => handleTrackTypeSelect('GPS')}
                          sx={{ 
                            flex: 1, 
                            py: 2,
                            borderWidth: form.vehicle.trackType === 'GPS' ? 0 : 2,
                            '&:hover': {
                              borderWidth: form.vehicle.trackType === 'GPS' ? 0 : 2,
                            }
                          }}
                        >
                          GPS Tracking
                        </Button>
                        <Button
                          variant={form.vehicle.trackType === 'SIM' ? 'contained' : 'outlined'}
                          color={form.vehicle.trackType === 'SIM' ? 'info' : 'primary'}
                          startIcon={<SimCard />}
                          onClick={() => handleTrackTypeSelect('SIM')}
                          sx={{ 
                            flex: 1, 
                            py: 2,
                            borderWidth: form.vehicle.trackType === 'SIM' ? 0 : 2,
                            '&:hover': {
                              borderWidth: form.vehicle.trackType === 'SIM' ? 0 : 2,
                            }
                          }}
                        >
                          SIM Tracking
                        </Button>
                      </Box>
                      {errors['vehicle.trackType'] && (
                        <Typography variant="caption" color="error" sx={{ mt: 1, display: 'block' }}>
                          {errors['vehicle.trackType']}
                        </Typography>
                      )}
                    </Box>
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                      <Person sx={{ mr: 2, color: '#1976d2', fontSize: 28 }} />
                      <Typography variant="h5" color="primary" sx={{ fontWeight: 600 }}>
                        Driver Details
                      </Typography>
                    </Box>
                    
                    <TextField
                      label="Driver Name"
                      value={form.driver.name || ''}
                      onChange={(e) => handleDriverChange('name', e.target.value)}
                      error={!!errors['driver.name']}
                      helperText={errors['driver.name']}
                      fullWidth
                      margin="normal"
                      variant="outlined"
                      size="large"
                      required
                      sx={{ mb: 2 }}
                    />
                    
                    <TextField
                      label="Mobile Number"
                      value={form.driver.mobile || ''}
                      onChange={(e) => handleDriverChange('mobile', e.target.value)}
                      error={!!errors['driver.mobile']}
                      helperText={errors['driver.mobile']}
                      fullWidth
                      margin="normal"
                      variant="outlined"
                      size="large"
                      required
                      sx={{ mb: 2 }}
                      InputProps={{
                        startAdornment: <Phone sx={{ mr: 1, color: 'text.secondary' }} />,
                      }}
                    />
                    
                    <TextField
                      label="License Number"
                      value={form.driver.licenceno || ''}
                      onChange={(e) => handleDriverChange('licenceno', e.target.value)}
                      error={!!errors['driver.licenceno']}
                      helperText={errors['driver.licenceno']}
                      fullWidth
                      margin="normal"
                      variant="outlined"
                      size="large"
                      required
                      InputProps={{
                        startAdornment: <Badge sx={{ mr: 1, color: 'text.secondary' }} />,
                      }}
                    />
                  </Grid>
                </Grid>

                <Divider sx={{ my: 4 }} />
                
                <Box textAlign="center">
                  <Button 
                    type="submit" 
                    variant="contained" 
                    color="primary" 
                    disabled={loading}
                    size="large"
                    startIcon={loading ? <CircularProgress size={20} /> : <Add />}
                    sx={{ 
                      px: 6, 
                      py: 2, 
                      fontSize: '1.2rem',
                      borderRadius: 2,
                      boxShadow: 4,
                      '&:hover': {
                        boxShadow: 8
                      }
                    }}
                  >
                    {loading ? 'Registering Vehicle...' : 'Register Vehicle'}
                  </Button>
                </Box>
              </form>
            </CardContent>
          </Card>
        </Container>
      </Box>

      {/* Footer */}
      <Box component="footer" sx={{ 
        py: 6, 
        backgroundColor: '#1976d2', 
        color: 'white',
        background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 100%)'
      }}>
        <Container maxWidth="lg">
          <Grid container spacing={4}>
            <Grid item xs={12} md={4}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <DirectionsCar sx={{ mr: 2, fontSize: 32 }} />
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  FleetTrack Pro
                </Typography>
              </Box>
              <Typography variant="body1" sx={{ opacity: 0.9 }}>
                Advanced fleet management solution with GPS and SIM tracking technology.
              </Typography>
            </Grid>
            <Grid item xs={12} md={4}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Features
              </Typography>
              <Stack spacing={1}>
                <Typography variant="body2" sx={{ opacity: 0.9 }}>• Real-time GPS Tracking</Typography>
                <Typography variant="body2" sx={{ opacity: 0.9 }}>• SIM-based Monitoring</Typography>
                <Typography variant="body2" sx={{ opacity: 0.9 }}>• Excel Data Storage</Typography>
                <Typography variant="body2" sx={{ opacity: 0.9 }}>• Analytics Dashboard</Typography>
              </Stack>
            </Grid>
            <Grid item xs={12} md={4}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Contact
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.9, mb: 1 }}>
                📧 kanthulashashank@gmail.com
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.9, mb: 1 }}>
                📞 +91 9177058068
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.9 }}>
                🌐 www.fleettrackpro.com
              </Typography>
            </Grid>
          </Grid>
          <Divider sx={{ my: 3, borderColor: 'rgba(255,255,255,0.2)' }} />
          <Typography variant="body2" align="center" sx={{ opacity: 0.8 }}>
            © 2025 FleetTrack Pro. All rights reserved. | Privacy Policy | Terms of Service
          </Typography>
        </Container>
      </Box>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(s => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert 
          severity={snackbar.severity} 
          onClose={() => setSnackbar(s => ({ ...s, open: false }))} 
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default App;
