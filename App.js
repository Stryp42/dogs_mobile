import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, Image, Alert, ActivityIndicator } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

const API_URL = 'http://10.140.49.141:8000';

export default function App() {
    const [view, setView] = useState('list');
    const [dogs, setDogs] = useState([]);
    const [selectedDog, setSelectedDog] = useState(null);
    const [searchName, setSearchName] = useState('');
    const [loading, setLoading] = useState(false);
    const [editingDogId, setEditingDogId] = useState(null);

    const [name, setName] = useState('');
    const [age, setAge] = useState('');
    const [description, setDescription] = useState('');
    const [imageUri, setImageUri] = useState(null);

    const fetchDogs = async (nameFilter = '') => {
        setLoading(true);
        try {
            const url = nameFilter ? `${API_URL}/api/v1/dogs?name=${nameFilter}` : `${API_URL}/api/v1/dogs`;
            const res = await fetch(url);
            const data = await res.json();
            setDogs(data);
        } catch (err) {
            console.error(err);
            Alert.alert("Network Error", "Could not connect to the backend.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDogs();
    }, []);

    const showDogDetails = async (id) => {
        try {
            const res = await fetch(`${API_URL}/api/v1/dogs/${id}`);
            const data = await res.json();
            setSelectedDog(data);
            setView('detail');
        } catch (err) {
            console.error(err);
            Alert.alert("Error", "Failed to load dog details.");
        }
    };

    const pickImage = async () => {
        const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (permissionResult.granted === false) {
            Alert.alert("Permission Denied", "The app needs access to your photos.");
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            quality: 1,
        });

        if (!result.canceled) {
            setImageUri(result.assets[0].uri);
        }
    };

    const handleCreateDog = async () => {
        if (!name || !age || !description || !imageUri) {
            Alert.alert("Warning", "Please fill in all fields and select a photo!");
            return;
        }

        try {
            const formDataToSend = new FormData();
            formDataToSend.append('name', name);
            formDataToSend.append('age', parseInt(age) || 0);
            formDataToSend.append('description', description);

            const uriParts = imageUri.split('.');
            const fileType = uriParts[uriParts.length - 1];

            formDataToSend.append('image', {
                uri: imageUri,
                name: `photo.${fileType}`,
                type: `image/${fileType === 'jpg' ? 'jpeg' : fileType}`,
            });

            const res = await fetch(`${API_URL}/api/v1/dogs`, {
                method: 'POST',
                body: formDataToSend,
            });

            if (res.ok) {
                setName(''); setAge(''); setDescription(''); setImageUri(null);
                fetchDogs();
                setView('list');
            } else {
                Alert.alert("Backend Error", "The server rejected the form data.");
            }
        } catch (err) {
            console.error(err);
            Alert.alert("Submission Error", "Something went wrong during the upload.");
        }
    };

    const handleUpdateDog = async () => {
        if (!name || !age || !description) {
            Alert.alert("Warning", "Please fill in all text fields!");
            return;
        }

        try {
            const formDataToSend = new FormData();
            formDataToSend.append('name', name);
            formDataToSend.append('age', parseInt(age) || 0);
            formDataToSend.append('description', description);

            
            if (imageUri && !imageUri.startsWith('http')) {
                const uriParts = imageUri.split('.');
                const fileType = uriParts[uriParts.length - 1];

                formDataToSend.append('image', {
                    uri: imageUri,
                    name: `photo.${fileType}`,
                    type: `image/${fileType === 'jpg' ? 'jpeg' : fileType}`,
                });
            }

            const res = await fetch(`${API_URL}/api/v1/dogs/${editingDogId}`, {
                method: 'PUT',
                body: formDataToSend,
            });

            if (res.ok) {
                setName(''); setAge(''); setDescription(''); setImageUri(null);
                setEditingDogId(null);
                fetchDogs();
                setView('list');
            } else {
                Alert.alert("Backend Error", "The server rejected the update.");
            }
        } catch (err) {
            console.error(err);
            Alert.alert("Update Error", "Something went wrong during the update.");
        }
    };

    const handleDeleteDog = async (id) => {
        Alert.alert(
            "Delete Pet",
            "Are you sure you want to delete this dog?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            const res = await fetch(`${API_URL}/api/v1/dogs/${id}`, {
                                method: 'DELETE'
                            });
                            if (res.ok) {
                                fetchDogs();
                            }
                        } catch (err) {
                            console.error(err);
                            Alert.alert("Error", "Failed to delete the entry.");
                        }
                    }
                }
            ]
        );
    };

    return (
        <View style={styles.container}>
            {/* HEADER */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => { setView('list'); fetchDogs(); }}>
                    <Text style={styles.headerTitle}>🐶 Dogs Club</Text>
                </TouchableOpacity>
                {view === 'list' && (
                    <TouchableOpacity style={styles.addButton} onPress={() => setView('create')}>
                        <Text style={styles.addButtonText}>+ Add</Text>
                    </TouchableOpacity>
                )}
            </View>

            {/* --- SCREEN 1: LIST VIEW --- */}
            {view === 'list' && (
                <View style={{ flex: 1 }}>
                    <View style={styles.searchContainer}>
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Search by name..."
                            value={searchName}
                            onChangeText={setSearchName}
                        />
                        <TouchableOpacity style={styles.searchButton} onPress={() => fetchDogs(searchName)}>
                            <Text style={styles.searchButtonText}>Find</Text>
                        </TouchableOpacity>
                    </View>

                    {loading ? (
                        <ActivityIndicator size="large" color="#007bff" style={{ marginTop: 20 }} />
                    ) : (
                        <ScrollView style={styles.listContainer}>
                            {dogs.map(dog => (
                                <View key={dog.id} style={styles.dogRow}>
                                    <Image source={{ uri: dog.image_url }} style={styles.avatar} />
                                    <View style={styles.dogInfo}>
                                        <Text style={styles.dogName}>{dog.name}</Text>
                                        <Text style={styles.dogAge}>{dog.age} years old</Text>
                                    </View>
                                    <View style={styles.actionButtonsRow}>
                                        <TouchableOpacity style={styles.openButton} onPress={() => showDogDetails(dog.id)}>
                                            <Text style={styles.openButtonText}>Open</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity style={styles.deleteButton} onPress={() => handleDeleteDog(dog.id)}>
                                            <Text style={styles.deleteButtonText}>Delete</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            ))}
                        </ScrollView>
                    )}
                </View>
            )}

            {/* --- SCREEN 2: DETAILS VIEW --- */}
            {view === 'detail' && selectedDog && (
                <ScrollView style={styles.detailsCard}>
                    <Image source={{ uri: selectedDog.image_url }} style={styles.bigImage} />
                    <Text style={styles.detailsName}>{selectedDog.name}</Text>
                    <Text style={styles.detailsAge}>Age: {selectedDog.age} years</Text>
                    <Text style={styles.detailsDesc}>{selectedDog.description}</Text>

                    <View style={styles.formButtonsRow}>
                        <TouchableOpacity style={styles.backButton} onPress={() => setView('list')}>
                            <Text style={styles.backButtonText}>Back</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.editButton}
                            onPress={() => {
                                setName(selectedDog.name);
                                setAge(selectedDog.age.toString());
                                setDescription(selectedDog.description);
                                setImageUri(selectedDog.image_url);
                                setEditingDogId(selectedDog.id);
                                setView('edit');
                            }}
                        >
                            <Text style={styles.editButtonText}>Edit Details</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            )}

            {/* --- SCREEN 3: CREATION FORM --- */}
            {view === 'create' && (
                <ScrollView style={styles.formContainer}>
                    <Text style={styles.formTitle}>Add New Pet</Text>

                    <Text style={styles.label}>Name:</Text>
                    <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Enter name" />

                    <Text style={styles.label}>Age:</Text>
                    <TextInput style={styles.input} value={age} onChangeText={setAge} placeholder="Enter age" keyboardType="numeric" />

                    <Text style={styles.label}>Description:</Text>
                    <TextInput style={[styles.input, { height: 80 }]} value={description} onChangeText={setDescription} placeholder="Enter description" multiline />

                    <TouchableOpacity style={styles.imagePickerButton} onPress={pickImage}>
                        <Text style={styles.imagePickerButtonText}>
                            {imageUri ? "✓ Photo Selected" : "Choose Photo from Gallery"}
                        </Text>
                    </TouchableOpacity>

                    {imageUri && <Image source={{ uri: imageUri }} style={styles.previewImage} />}

                    <View style={styles.formButtonsRow}>
                        <TouchableOpacity style={styles.saveButton} onPress={handleCreateDog}>
                            <Text style={styles.saveButtonText}>Save Pet</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.cancelButton} onPress={() => setView('list')}>
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            )}

            {/* --- SCREEN 4: EDIT FORM --- */}
            {view === 'edit' && (
                <ScrollView style={styles.formContainer}>
                    <Text style={styles.formTitle}>Edit Pet Details</Text>

                    <Text style={styles.label}>Name:</Text>
                    <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Enter name" />

                    <Text style={styles.label}>Age:</Text>
                    <TextInput style={styles.input} value={age} onChangeText={setAge} placeholder="Enter age" keyboardType="numeric" />

                    <Text style={styles.label}>Description:</Text>
                    <TextInput style={[styles.input, { height: 80 }]} value={description} onChangeText={setDescription} placeholder="Enter description" multiline />

                    <TouchableOpacity style={styles.imagePickerButton} onPress={pickImage}>
                        <Text style={styles.imagePickerButtonText}>Replace Photo (Optional)</Text>
                    </TouchableOpacity>

                    {imageUri && <Image source={{ uri: imageUri }} style={styles.previewImage} />}

                    <View style={styles.formButtonsRow}>
                        <TouchableOpacity style={styles.saveButton} onPress={handleUpdateDog}>
                            <Text style={styles.saveButtonText}>Update</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.cancelButton} onPress={() => setView('detail')}>
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff', paddingTop: 50 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 15, borderBottomWidth: 1, borderColor: '#eee' },
    headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#333' },
    addButton: { backgroundColor: '#28a745', paddingVertical: 8, paddingHorizontal: 15, borderRadius: 5 },
    addButtonText: { color: '#fff', fontWeight: 'bold' },
    searchContainer: { flexDirection: 'row', padding: 15, gap: 10 },
    searchInput: { flex: 1, borderWidth: 1, borderColor: '#ccc', borderRadius: 5, paddingHorizontal: 10, height: 40 },
    searchButton: { backgroundColor: '#007bff', justifyContent: 'center', paddingHorizontal: 15, borderRadius: 5 },
    searchButtonText: { color: '#fff', fontWeight: 'bold' },
    listContainer: { paddingHorizontal: 15 },
    dogRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderColor: '#eee' },
    avatar: { width: 55, height: 55, borderRadius: 27.5, backgroundColor: '#eee' },
    dogInfo: { flex: 1, marginLeft: 15 },
    dogName: { fontSize: 18, fontWeight: 'bold', color: '#222' },
    dogAge: { fontSize: 14, color: '#666', marginTop: 2 },
    actionButtonsRow: { flexDirection: 'row', gap: 5 },
    openButton: { backgroundColor: '#17a2b8', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 4 },
    openButtonText: { color: '#fff', fontWeight: 'bold' },
    deleteButton: { backgroundColor: '#dc3545', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 4 },
    deleteButtonText: { color: '#fff', fontWeight: 'bold' },
    detailsCard: { padding: 20 },
    bigImage: { width: '100%', height: 280, borderRadius: 10, backgroundColor: '#eee' },
    detailsName: { fontSize: 26, fontWeight: 'bold', marginTop: 15, color: '#111' },
    detailsAge: { fontSize: 16, color: '#555', marginTop: 5, fontWeight: '500' },
    detailsDesc: { fontSize: 16, color: '#444', marginTop: 10, lineHeight: 22 },
    backButton: { flex: 1, backgroundColor: '#6c757d', alignItems: 'center', borderRadius: 5, paddingVertical: 12 },
    backButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
    editButton: { flex: 1, backgroundColor: '#ffc107', alignItems: 'center', borderRadius: 5, paddingVertical: 12 },
    editButtonText: { color: '#000', fontWeight: 'bold', fontSize: 16 },
    formContainer: { padding: 20 },
    formTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 15 },
    label: { fontSize: 15, fontWeight: 'bold', color: '#444', marginTop: 10 },
    input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 5, padding: 10, marginTop: 5, fontSize: 16 },
    imagePickerButton: { backgroundColor: '#f0f0f0', borderWidth: 1, borderColor: '#bbb', borderStyle: 'dashed', alignItems: 'center', borderRadius: 5, marginTop: 15, paddingVertical: 12 },
    imagePickerButtonText: { color: '#333', fontWeight: 'bold' },
    previewImage: { width: 100, height: 100, borderRadius: 5, marginTop: 10, alignSelf: 'center' },
    formButtonsRow: { flexDirection: 'row', gap: 10, marginTop: 25, marginBottom: 40 },
    saveButton: { flex: 1, backgroundColor: '#28a745', paddingVertical: 12, alignItems: 'center', borderRadius: 5 },
    saveButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
    cancelButton: { flex: 1, backgroundColor: '#6c757d', paddingVertical: 12, alignItems: 'center', borderRadius: 5 },
    cancelButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});